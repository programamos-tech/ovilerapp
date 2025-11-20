import { PurchaseOrder, PurchaseOrderItem } from '@/types'
import { supabase } from './supabase'

// Función helper para convertir de snake_case (DB) a camelCase (TypeScript)
function mapPurchaseOrderFromDB(orderRow: any, items: any[]): PurchaseOrder {
  return {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    supplierId: orderRow.supplier_id,
    supplierName: orderRow.supplier_name,
    status: orderRow.status as PurchaseOrder['status'],
    estimatedDeliveryDate: orderRow.estimated_delivery_date || undefined,
    receivedDate: orderRow.received_date || undefined,
    total: Number(orderRow.total),
    items: items.map(mapPurchaseOrderItemFromDB),
    notes: orderRow.notes || undefined,
    invoiceNumber: orderRow.invoice_number || undefined,
    createdBy: orderRow.created_by || undefined,
    createdByName: orderRow.created_by_name || undefined,
    createdAt: orderRow.created_at,
    updatedAt: orderRow.updated_at,
    // Información de pago
    paidAmount: orderRow.paid_amount ? Number(orderRow.paid_amount) : 0,
    pendingAmount: orderRow.pending_amount ? Number(orderRow.pending_amount) : Number(orderRow.total),
    paymentStatus: (orderRow.payment_status || 'pending') as PurchaseOrder['paymentStatus']
  }
}

function mapPurchaseOrderItemFromDB(itemRow: any): PurchaseOrderItem {
  return {
    id: itemRow.id,
    purchaseOrderId: itemRow.purchase_order_id,
    productId: itemRow.product_id,
    productName: itemRow.product_name,
    productReference: itemRow.product_reference || undefined,
    quantity: itemRow.quantity,
    unitPrice: Number(itemRow.unit_price),
    receivedQuantity: itemRow.received_quantity || undefined,
    total: Number(itemRow.total)
  }
}

// Función helper para convertir de camelCase (TypeScript) a snake_case (DB)
function mapPurchaseOrderToDB(order: Partial<PurchaseOrder>): any {
  const dbData: any = {}
  if (order.supplierId !== undefined) dbData.supplier_id = order.supplierId
  if (order.supplierName !== undefined) dbData.supplier_name = order.supplierName
  if (order.status !== undefined) dbData.status = order.status
  if (order.estimatedDeliveryDate !== undefined) dbData.estimated_delivery_date = order.estimatedDeliveryDate
  if (order.receivedDate !== undefined) dbData.received_date = order.receivedDate
  if (order.total !== undefined) dbData.total = order.total
  if (order.notes !== undefined) dbData.notes = order.notes
  if (order.invoiceNumber !== undefined) dbData.invoice_number = order.invoiceNumber
  if (order.createdBy !== undefined) dbData.created_by = order.createdBy
  if (order.createdByName !== undefined) dbData.created_by_name = order.createdByName
  dbData.updated_at = new Date().toISOString()
  return dbData
}

function mapPurchaseOrderItemToDB(item: Partial<PurchaseOrderItem>, orderId: string): any {
  const dbData: any = {
    purchase_order_id: orderId
  }
  // Permitir product_id NULL si el producto no existe aún (productos manuales)
  if (item.productId !== undefined) {
    dbData.product_id = item.productId && item.productId.trim() !== '' ? item.productId : null
  }
  if (item.productName !== undefined) dbData.product_name = item.productName
  if (item.productReference !== undefined) dbData.product_reference = item.productReference || null
  if (item.quantity !== undefined) dbData.quantity = item.quantity
  if (item.unitPrice !== undefined) dbData.unit_price = item.unitPrice
  if (item.receivedQuantity !== undefined) dbData.received_quantity = item.receivedQuantity || null
  if (item.total !== undefined) dbData.total = item.total
  return dbData
}

export class PurchaseOrdersService {
  // Obtener todas las órdenes de compra
  static async getAllPurchaseOrders(): Promise<PurchaseOrder[]> {
    try {
      const { data: orders, error: ordersError } = await supabase
        .from('purchase_orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (ordersError) {
        console.error('Error obteniendo órdenes de compra:', ordersError)
        return []
      }

      if (!orders || orders.length === 0) {
        return []
      }

      // Obtener items para cada orden
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const { data: items, error: itemsError } = await supabase
            .from('purchase_order_items')
            .select('*')
            .eq('purchase_order_id', order.id)
            .order('created_at', { ascending: true })

          if (itemsError) {
            console.error(`Error obteniendo items de orden ${order.id}:`, itemsError)
            return mapPurchaseOrderFromDB(order, [])
          }

          return mapPurchaseOrderFromDB(order, items || [])
        })
      )

      return ordersWithItems
    } catch (error) {
      console.error('Error obteniendo órdenes de compra:', error)
      return []
    }
  }

  // Obtener orden por ID
  static async getPurchaseOrderById(id: string): Promise<PurchaseOrder | null> {
    try {
      const { data: order, error: orderError } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('id', id)
        .single()

      if (orderError || !order) {
        console.error('Error obteniendo orden de compra:', orderError)
        return null
      }

      const { data: items, error: itemsError } = await supabase
        .from('purchase_order_items')
        .select('*')
        .eq('purchase_order_id', id)
        .order('created_at', { ascending: true })

      if (itemsError) {
        console.error('Error obteniendo items de orden:', itemsError)
        return mapPurchaseOrderFromDB(order, [])
      }

      return mapPurchaseOrderFromDB(order, items || [])
    } catch (error) {
      console.error('Error obteniendo orden de compra:', error)
      return null
    }
  }

  // Obtener órdenes por proveedor
  static async getPurchaseOrdersBySupplier(supplierId: string): Promise<PurchaseOrder[]> {
    try {
      const { data: orders, error: ordersError } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('created_at', { ascending: false })

      if (ordersError) {
        console.error('Error obteniendo órdenes por proveedor:', ordersError)
        return []
      }

      if (!orders || orders.length === 0) {
        return []
      }

      // Obtener items para cada orden
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const { data: items, error: itemsError } = await supabase
            .from('purchase_order_items')
            .select('*')
            .eq('purchase_order_id', order.id)
            .order('created_at', { ascending: true })

          if (itemsError) {
            return mapPurchaseOrderFromDB(order, [])
          }

          return mapPurchaseOrderFromDB(order, items || [])
        })
      )

      return ordersWithItems
    } catch (error) {
      console.error('Error obteniendo órdenes por proveedor:', error)
      return []
    }
  }

  // Generar número de orden único
  static async generateOrderNumber(): Promise<string> {
    try {
      const year = new Date().getFullYear()
      const { count, error } = await supabase
        .from('purchase_orders')
        .select('*', { count: 'exact', head: true })
        .like('order_number', `OC-${year}-%`)

      if (error) {
        console.error('Error contando órdenes:', error)
        return `OC-${year}-001`
      }

      const nextNumber = (count || 0) + 1
      return `OC-${year}-${String(nextNumber).padStart(3, '0')}`
    } catch (error) {
      console.error('Error generando número de orden:', error)
      const year = new Date().getFullYear()
      return `OC-${year}-001`
    }
  }

  // Crear nueva orden de compra
  static async createPurchaseOrder(orderData: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>): Promise<{ order: PurchaseOrder | null, error: string | null }> {
    try {
      // Generar número de orden
      const orderNumber = await this.generateOrderNumber()

      // Calcular total de items
      const total = orderData.items.reduce((sum, item) => sum + item.total, 0)

      // Crear la orden
      const dbOrderData = mapPurchaseOrderToDB(orderData)
      dbOrderData.order_number = orderNumber
      dbOrderData.total = total
      dbOrderData.created_at = new Date().toISOString()

      const { data: order, error: orderError } = await supabase
        .from('purchase_orders')
        .insert(dbOrderData)
        .select()
        .single()

      if (orderError || !order) {
        console.error('Error creando orden de compra:', orderError)
        return { order: null, error: orderError?.message || 'Error creando orden' }
      }

      // Crear los items
      if (orderData.items && orderData.items.length > 0) {
        const itemsData = orderData.items.map(item => mapPurchaseOrderItemToDB(item, order.id))
        
        const { error: itemsError } = await supabase
          .from('purchase_order_items')
          .insert(itemsData)

        if (itemsError) {
          console.error('Error creando items de orden:', itemsError)
          // Intentar eliminar la orden creada
          await supabase.from('purchase_orders').delete().eq('id', order.id)
          return { order: null, error: itemsError.message }
        }
      }

      // Obtener la orden completa con items
      const completeOrder = await this.getPurchaseOrderById(order.id)
      return { order: completeOrder, error: null }
    } catch (error: any) {
      console.error('Error creando orden de compra:', error)
      return { order: null, error: error.message || 'Error desconocido' }
    }
  }

  // Actualizar orden de compra
  static async updatePurchaseOrder(id: string, orderData: Partial<Omit<PurchaseOrder, 'id' | 'orderNumber' | 'createdAt'>>): Promise<{ order: PurchaseOrder | null, error: string | null }> {
    try {
      // Si se actualizan los items, recalcular el total
      let total = orderData.total
      if (orderData.items) {
        total = orderData.items.reduce((sum, item) => sum + item.total, 0)
      }

      // Actualizar la orden
      const dbOrderData = mapPurchaseOrderToDB(orderData)
      if (total !== undefined) {
        dbOrderData.total = total
      }

      const { error: orderError } = await supabase
        .from('purchase_orders')
        .update(dbOrderData)
        .eq('id', id)

      if (orderError) {
        console.error('Error actualizando orden de compra:', orderError)
        return { order: null, error: orderError.message }
      }

      // Si se actualizaron los items, actualizarlos también
    if (orderData.items) {
        // Eliminar items existentes
        await supabase
          .from('purchase_order_items')
          .delete()
          .eq('purchase_order_id', id)

        // Insertar nuevos items
        const itemsData = orderData.items.map(item => mapPurchaseOrderItemToDB(item, id))
        
        const { error: itemsError } = await supabase
          .from('purchase_order_items')
          .insert(itemsData)

        if (itemsError) {
          console.error('Error actualizando items de orden:', itemsError)
          return { order: null, error: itemsError.message }
        }
      }

      // Obtener la orden actualizada
      const updatedOrder = await this.getPurchaseOrderById(id)
      if (!updatedOrder) {
        return { order: null, error: 'Orden no encontrada después de actualizar' }
      }

      return { order: updatedOrder, error: null }
    } catch (error: any) {
      console.error('Error actualizando orden de compra:', error)
      return { order: null, error: error.message || 'Error desconocido' }
    }
  }

  // Actualizar estado de orden
  static async updateOrderStatus(id: string, status: PurchaseOrder['status'], receivedDate?: string): Promise<boolean> {
    try {
      const updateData: any = { status }
      if (receivedDate) {
        updateData.received_date = receivedDate
      }
      updateData.updated_at = new Date().toISOString()

      const { error } = await supabase
        .from('purchase_orders')
        .update(updateData)
        .eq('id', id)

      if (error) {
        console.error('Error actualizando estado de orden:', error)
        return false
      }
    
    return true
    } catch (error) {
      console.error('Error actualizando estado de orden:', error)
      return false
    }
  }

  // Eliminar orden de compra
  static async deletePurchaseOrder(id: string): Promise<boolean> {
    try {
      // Los items se eliminarán automáticamente por CASCADE
      const { error } = await supabase
        .from('purchase_orders')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error eliminando orden de compra:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error eliminando orden de compra:', error)
      return false
    }
  }
}
