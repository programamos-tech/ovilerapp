import { Supplier } from '@/types'
import { supabase } from './supabase'

// Función helper para convertir de snake_case (DB) a camelCase (TypeScript)
function mapSupplierFromDB(row: any): Supplier {
  return {
    id: row.id,
    name: row.name,
    nit: row.nit || undefined,
    email: row.email || undefined,
    phone: row.phone,
    address: row.address || undefined,
    city: row.city || undefined,
    state: row.state || undefined,
    contactPerson: row.contact_person || undefined,
    contactPhone: row.contact_phone || undefined,
    paymentTerms: row.payment_terms as 'cash' | 'credit',
    creditDays: row.credit_days || undefined,
    rating: row.rating ? Number(row.rating) : undefined,
    status: row.status as 'active' | 'inactive',
    notes: row.notes || undefined,
    totalPurchased: row.total_purchased ? Number(row.total_purchased) : 0,
    totalOrders: row.total_orders || 0,
    averageDeliveryDays: row.average_delivery_days || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

// Función helper para convertir de camelCase (TypeScript) a snake_case (DB)
function mapSupplierToDB(supplier: Partial<Supplier>): any {
  const dbData: any = {}
  if (supplier.name !== undefined) dbData.name = supplier.name
  if (supplier.nit !== undefined) dbData.nit = supplier.nit
  if (supplier.email !== undefined) dbData.email = supplier.email
  if (supplier.phone !== undefined) dbData.phone = supplier.phone
  if (supplier.address !== undefined) dbData.address = supplier.address
  if (supplier.city !== undefined) dbData.city = supplier.city
  if (supplier.state !== undefined) dbData.state = supplier.state
  if (supplier.contactPerson !== undefined) dbData.contact_person = supplier.contactPerson
  if (supplier.contactPhone !== undefined) dbData.contact_phone = supplier.contactPhone
  if (supplier.paymentTerms !== undefined) dbData.payment_terms = supplier.paymentTerms
  if (supplier.creditDays !== undefined) dbData.credit_days = supplier.creditDays
  if (supplier.rating !== undefined) dbData.rating = supplier.rating
  if (supplier.status !== undefined) dbData.status = supplier.status
  if (supplier.notes !== undefined) dbData.notes = supplier.notes
  if (supplier.totalPurchased !== undefined) dbData.total_purchased = supplier.totalPurchased
  if (supplier.totalOrders !== undefined) dbData.total_orders = supplier.totalOrders
  if (supplier.averageDeliveryDays !== undefined) dbData.average_delivery_days = supplier.averageDeliveryDays
  dbData.updated_at = new Date().toISOString()
  return dbData
}

export class SuppliersService {
  // Obtener todos los proveedores
  static async getAllSuppliers(): Promise<Supplier[]> {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error obteniendo proveedores:', error)
        return []
      }

      return (data || []).map(mapSupplierFromDB)
    } catch (error) {
      console.error('Error obteniendo proveedores:', error)
      return []
    }
  }

  // Obtener proveedor por ID
  static async getSupplierById(id: string): Promise<Supplier | null> {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        console.error('Error obteniendo proveedor:', error)
        return null
      }

      return data ? mapSupplierFromDB(data) : null
    } catch (error) {
      console.error('Error obteniendo proveedor:', error)
      return null
    }
  }

  // Crear nuevo proveedor
  static async createSupplier(supplierData: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ supplier: Supplier | null, error: string | null }> {
    try {
      const dbData = mapSupplierToDB(supplierData)
      dbData.created_at = new Date().toISOString()
      
      // Asegurar valores por defecto
      if (dbData.total_purchased === undefined) dbData.total_purchased = 0
      if (dbData.total_orders === undefined) dbData.total_orders = 0
      if (dbData.average_delivery_days === undefined) dbData.average_delivery_days = 0

      const { data, error } = await supabase
        .from('suppliers')
        .insert(dbData)
        .select()
        .single()

      if (error) {
        console.error('Error creando proveedor:', error)
        return { supplier: null, error: error.message }
      }

      return { supplier: data ? mapSupplierFromDB(data) : null, error: null }
    } catch (error: any) {
      console.error('Error creando proveedor:', error)
      return { supplier: null, error: error.message || 'Error desconocido' }
    }
  }

  // Actualizar proveedor
  static async updateSupplier(id: string, supplierData: Partial<Omit<Supplier, 'id' | 'createdAt'>>): Promise<{ supplier: Supplier | null, error: string | null }> {
    try {
      const dbData = mapSupplierToDB(supplierData)

      const { data, error } = await supabase
        .from('suppliers')
        .update(dbData)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error actualizando proveedor:', error)
        return { supplier: null, error: error.message }
      }

      if (!data) {
        return { supplier: null, error: 'Proveedor no encontrado' }
      }

      return { supplier: mapSupplierFromDB(data), error: null }
    } catch (error: any) {
      console.error('Error actualizando proveedor:', error)
      return { supplier: null, error: error.message || 'Error desconocido' }
    }
  }

  // Eliminar proveedor
  static async deleteSupplier(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error eliminando proveedor:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error eliminando proveedor:', error)
      return false
    }
  }
}

