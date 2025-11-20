import { SupplierPayment } from '@/types'
import { supabase } from './supabase'

// Función helper para convertir de snake_case (DB) a camelCase (TypeScript)
function mapSupplierPaymentFromDB(row: any): SupplierPayment {
  return {
    id: row.id,
    purchaseOrderId: row.purchase_order_id,
    supplierId: row.supplier_id,
    amount: Number(row.amount),
    paymentDate: row.payment_date,
    paymentMethod: row.payment_method as SupplierPayment['paymentMethod'],
    referenceNumber: row.reference_number || undefined,
    description: row.description || undefined,
    cashMovementId: row.cash_movement_id || undefined,
    userId: row.user_id || undefined,
    userName: row.user_name || undefined,
    status: row.status as SupplierPayment['status'],
    cancelledAt: row.cancelled_at || undefined,
    cancelledBy: row.cancelled_by || undefined,
    cancelledReason: row.cancelled_reason || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export class SupplierPaymentsService {
  // Obtener todos los pagos de una orden de compra
  static async getPaymentsByOrderId(orderId: string): Promise<SupplierPayment[]> {
    try {
      const { data, error } = await supabase
        .from('supplier_payments')
        .select('*')
        .eq('purchase_order_id', orderId)
        .order('payment_date', { ascending: false })

      if (error) {
        console.error('Error obteniendo pagos:', error)
        return []
      }

      return (data || []).map(mapSupplierPaymentFromDB)
    } catch (error) {
      console.error('Error obteniendo pagos:', error)
      return []
    }
  }

  // Obtener todos los pagos de un proveedor
  static async getPaymentsBySupplierId(supplierId: string): Promise<SupplierPayment[]> {
    try {
      const { data, error } = await supabase
        .from('supplier_payments')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('payment_date', { ascending: false })

      if (error) {
        console.error('Error obteniendo pagos del proveedor:', error)
        return []
      }

      return (data || []).map(mapSupplierPaymentFromDB)
    } catch (error) {
      console.error('Error obteniendo pagos del proveedor:', error)
      return []
    }
  }

  // Registrar un pago a un proveedor
  static async createPayment(
    orderId: string,
    supplierId: string,
    amount: number,
    paymentMethod: SupplierPayment['paymentMethod'],
    paymentDate: string,
    cashBoxId: string,
    userId?: string,
    userName?: string,
    referenceNumber?: string,
    description?: string
  ): Promise<{ payment: SupplierPayment | null; error: string | null }> {
    try {
      // 1. Crear el movimiento de caja (salida de dinero)
      const { data: cashMovement, error: cashError } = await supabase
        .from('cash_movements')
        .insert({
          cash_box_id: cashBoxId,
          type: 'expense',
          amount: amount,
          description: `Pago a proveedor - Orden ${orderId}`,
          reference_type: 'purchase_order_payment',
          reference_id: orderId,
          payment_method: paymentMethod,
          user_id: userId,
          user_name: userName,
          notes: description,
          status: 'completed'
        })
        .select()
        .single()

      if (cashError || !cashMovement) {
        console.error('Error creando movimiento de caja:', cashError)
        return { payment: null, error: 'Error registrando movimiento de caja' }
      }

      // 2. Crear el pago al proveedor
      const { data: payment, error: paymentError } = await supabase
        .from('supplier_payments')
        .insert({
          purchase_order_id: orderId,
          supplier_id: supplierId,
          amount: amount,
          payment_date: paymentDate,
          payment_method: paymentMethod,
          reference_number: referenceNumber,
          description: description,
          cash_movement_id: cashMovement.id,
          user_id: userId,
          user_name: userName,
          status: 'completed'
        })
        .select()
        .single()

      if (paymentError) {
        console.error('Error creando pago:', paymentError)
        // Revertir el movimiento de caja si el pago falla
        await supabase
          .from('cash_movements')
          .update({ status: 'cancelled' })
          .eq('id', cashMovement.id)
        return { payment: null, error: paymentError.message }
      }

      return { payment: payment ? mapSupplierPaymentFromDB(payment) : null, error: null }
    } catch (error: any) {
      console.error('Error creando pago:', error)
      return { payment: null, error: error.message || 'Error desconocido' }
    }
  }

  // Cancelar un pago
  static async cancelPayment(
    paymentId: string,
    reason: string,
    userId?: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      // Obtener el pago
      const { data: payment, error: fetchError } = await supabase
        .from('supplier_payments')
        .select('*, cash_movement_id')
        .eq('id', paymentId)
        .single()

      if (fetchError || !payment) {
        return { success: false, error: 'Pago no encontrado' }
      }

      // Cancelar el pago
      const { error: cancelError } = await supabase
        .from('supplier_payments')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          cancelled_by: userId,
          cancelled_reason: reason
        })
        .eq('id', paymentId)

      if (cancelError) {
        return { success: false, error: cancelError.message }
      }

      // Revertir el movimiento de caja (si existe)
      if (payment.cash_movement_id) {
        await supabase
          .from('cash_movements')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
            cancelled_by: userId
          })
          .eq('id', payment.cash_movement_id)
      }

      return { success: true, error: null }
    } catch (error: any) {
      console.error('Error cancelando pago:', error)
      return { success: false, error: error.message || 'Error desconocido' }
    }
  }

  // Obtener el total pagado de una orden
  static async getTotalPaidByOrderId(orderId: string): Promise<number> {
    try {
      const { data, error } = await supabase
        .from('supplier_payments')
        .select('amount')
        .eq('purchase_order_id', orderId)
        .eq('status', 'completed')

      if (error) {
        console.error('Error obteniendo total pagado:', error)
        return 0
      }

      return (data || []).reduce((sum, payment) => sum + Number(payment.amount), 0)
    } catch (error) {
      console.error('Error obteniendo total pagado:', error)
      return 0
    }
  }
}

