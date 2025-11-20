import { CashBox, CashMovement } from '@/types'
import { supabase } from './supabase'

// Función helper para convertir de snake_case (DB) a camelCase (TypeScript)
function mapCashBoxFromDB(row: any): CashBox {
  return {
    id: row.id,
    name: row.name,
    currentBalance: Number(row.current_balance),
    initialBalance: Number(row.initial_balance),
    status: row.status as CashBox['status'],
    openedAt: row.opened_at || undefined,
    closedAt: row.closed_at || undefined,
    openedBy: row.opened_by || undefined,
    closedBy: row.closed_by || undefined,
    notes: row.notes || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapCashMovementFromDB(row: any): CashMovement {
  return {
    id: row.id,
    cashBoxId: row.cash_box_id,
    type: row.type as CashMovement['type'],
    amount: Number(row.amount),
    description: row.description,
    referenceType: row.reference_type as CashMovement['referenceType'] || undefined,
    referenceId: row.reference_id || undefined,
    paymentMethod: row.payment_method as CashMovement['paymentMethod'],
    userId: row.user_id || undefined,
    userName: row.user_name || undefined,
    notes: row.notes || undefined,
    status: row.status as CashMovement['status'],
    cancelledAt: row.cancelled_at || undefined,
    cancelledBy: row.cancelled_by || undefined,
    cancelledReason: row.cancelled_reason || undefined,
    createdAt: row.created_at
  }
}

export class CashBoxService {
  // Obtener la caja principal (o la primera caja abierta)
  static async getMainCashBox(): Promise<CashBox | null> {
    try {
      const { data, error } = await supabase
        .from('cash_box')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: true })
        .limit(1)
        .single()

      if (error) {
        console.error('Error obteniendo caja principal:', error)
        return null
      }

      return data ? mapCashBoxFromDB(data) : null
    } catch (error) {
      console.error('Error obteniendo caja principal:', error)
      return null
    }
  }

  // Obtener todas las cajas
  static async getAllCashBoxes(): Promise<CashBox[]> {
    try {
      const { data, error } = await supabase
        .from('cash_box')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error obteniendo cajas:', error)
        return []
      }

      return (data || []).map(mapCashBoxFromDB)
    } catch (error) {
      console.error('Error obteniendo cajas:', error)
      return []
    }
  }

  // Obtener movimientos de una caja
  static async getCashMovements(
    cashBoxId: string,
    limit: number = 100
  ): Promise<CashMovement[]> {
    try {
      const { data, error } = await supabase
        .from('cash_movements')
        .select('*')
        .eq('cash_box_id', cashBoxId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Error obteniendo movimientos:', error)
        return []
      }

      return (data || []).map(mapCashMovementFromDB)
    } catch (error) {
      console.error('Error obteniendo movimientos:', error)
      return []
    }
  }

  // Crear un ajuste manual de caja
  static async createAdjustment(
    cashBoxId: string,
    type: 'income' | 'expense',
    amount: number,
    description: string,
    userId?: string,
    userName?: string,
    notes?: string
  ): Promise<{ movement: CashMovement | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('cash_movements')
        .insert({
          cash_box_id: cashBoxId,
          type: type,
          amount: amount,
          description: description,
          reference_type: 'adjustment',
          payment_method: 'cash',
          user_id: userId,
          user_name: userName,
          notes: notes,
          status: 'completed'
        })
        .select()
        .single()

      if (error) {
        console.error('Error creando ajuste:', error)
        return { movement: null, error: error.message }
      }

      return { movement: data ? mapCashMovementFromDB(data) : null, error: null }
    } catch (error: any) {
      console.error('Error creando ajuste:', error)
      return { movement: null, error: error.message || 'Error desconocido' }
    }
  }

  // Abrir una caja
  static async openCashBox(
    cashBoxId: string,
    initialBalance: number,
    userId?: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await supabase
        .from('cash_box')
        .update({
          status: 'open',
          current_balance: initialBalance,
          initial_balance: initialBalance,
          opened_at: new Date().toISOString(),
          opened_by: userId
        })
        .eq('id', cashBoxId)

      if (error) {
        return { success: false, error: error.message }
      }

      // Registrar movimiento de apertura
      await supabase
        .from('cash_movements')
        .insert({
          cash_box_id: cashBoxId,
          type: 'income',
          amount: initialBalance,
          description: 'Apertura de caja',
          reference_type: 'opening',
          payment_method: 'cash',
          user_id: userId,
          status: 'completed'
        })

      return { success: true, error: null }
    } catch (error: any) {
      console.error('Error abriendo caja:', error)
      return { success: false, error: error.message || 'Error desconocido' }
    }
  }

  // Cerrar una caja
  static async closeCashBox(
    cashBoxId: string,
    finalBalance: number,
    userId?: string,
    notes?: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      const cashBox = await this.getMainCashBox()
      if (!cashBox || cashBox.id !== cashBoxId) {
        return { success: false, error: 'Caja no encontrada' }
      }

      // Registrar movimiento de cierre
      await supabase
        .from('cash_movements')
        .insert({
          cash_box_id: cashBoxId,
          type: 'expense',
          amount: cashBox.currentBalance - finalBalance,
          description: 'Cierre de caja',
          reference_type: 'closing',
          payment_method: 'cash',
          user_id: userId,
          notes: notes,
          status: 'completed'
        })

      // Cerrar la caja
      const { error } = await supabase
        .from('cash_box')
        .update({
          status: 'closed',
          current_balance: finalBalance,
          closed_at: new Date().toISOString(),
          closed_by: userId,
          notes: notes
        })
        .eq('id', cashBoxId)

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true, error: null }
    } catch (error: any) {
      console.error('Error cerrando caja:', error)
      return { success: false, error: error.message || 'Error desconocido' }
    }
  }
}

