'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { X, DollarSign, Calendar, CreditCard, Building2 } from 'lucide-react'
import { PurchaseOrder, SupplierPayment, CashBox } from '@/types'
import { SupplierPaymentsService } from '@/lib/supplier-payments-service'
import { CashBoxService } from '@/lib/cash-box-service'
import { useAuth } from '@/contexts/auth-context'
import { toast } from 'sonner'

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  order: PurchaseOrder | null
  onPaymentComplete: () => void
}

export function PaymentModal({ isOpen, onClose, order, onPaymentComplete }: PaymentModalProps) {
  const { user } = useAuth()
  const [cashBox, setCashBox] = useState<CashBox | null>(null)
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState<SupplierPayment['paymentMethod']>('cash')
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [referenceNumber, setReferenceNumber] = useState<string>('')
  const [description, setDescription] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentHistory, setPaymentHistory] = useState<SupplierPayment[]>([])

  useEffect(() => {
    if (isOpen && order) {
      loadCashBox()
      loadPaymentHistory()
      // Establecer el monto pendiente como valor por defecto
      setPaymentAmount(order.pendingAmount || order.total)
    }
  }, [isOpen, order])

  const loadCashBox = async () => {
    const box = await CashBoxService.getMainCashBox()
    setCashBox(box)
  }

  const loadPaymentHistory = async () => {
    if (!order) return
    const payments = await SupplierPaymentsService.getPaymentsByOrderId(order.id)
    setPaymentHistory(payments)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!order || !cashBox) {
      toast.error('Error: No se pudo cargar la información necesaria')
      return
    }

    if (paymentAmount <= 0) {
      toast.error('El monto debe ser mayor a cero')
      return
    }

    if (paymentAmount > (order.pendingAmount || order.total)) {
      toast.error(`El monto no puede ser mayor al pendiente ($${(order.pendingAmount || order.total).toLocaleString('es-CO')})`)
      return
    }

    if (paymentMethod !== 'cash' && paymentAmount > cashBox.currentBalance) {
      toast.error('No hay suficiente saldo en caja')
      return
    }

    setIsSubmitting(true)

    try {
      const paymentDateISO = new Date(paymentDate).toISOString()
      
      const result = await SupplierPaymentsService.createPayment(
        order.id,
        order.supplierId,
        paymentAmount,
        paymentMethod,
        paymentDateISO,
        cashBox.id,
        user?.id,
        user?.name,
        referenceNumber || undefined,
        description || undefined
      )

      if (result.error) {
        toast.error(result.error)
        return
      }

      toast.success('Pago registrado exitosamente')
      
      // Limpiar formulario
      setPaymentAmount(order.pendingAmount || order.total)
      setPaymentMethod('cash')
      setReferenceNumber('')
      setDescription('')
      
      // Recargar historial y caja
      await loadPaymentHistory()
      await loadCashBox()
      
      // Notificar al componente padre
      onPaymentComplete()
    } catch (error: any) {
      console.error('Error registrando pago:', error)
      toast.error('Error al registrar el pago')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen || !order) return null

  const totalPaid = paymentHistory.reduce((sum, p) => sum + p.amount, 0)
  const pendingAmount = order.total - totalPaid

  return (
    <div className="fixed inset-0 xl:left-64 bg-white/70 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1A1A1A] rounded-none xl:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-0 xl:border border-gray-200 dark:border-[rgba(255,255,255,0.06)]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-200 dark:border-[rgba(255,255,255,0.06)] flex-shrink-0" style={{ backgroundColor: 'rgba(92, 156, 124, 0.1)' }}>
          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5 md:h-8 md:w-8" style={{ color: 'var(--sidebar-orange)' }} />
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">
                Registrar Pago
              </h2>
              <p className="text-xs md:text-sm text-gray-600 dark:text-gray-300">
                Orden #{order.orderNumber} - {order.supplierName}
              </p>
            </div>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {/* Resumen de pagos */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-50 dark:bg-[#1F1F1F] p-4 rounded-lg">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Orden</div>
              <div className="text-lg font-bold text-gray-900 dark:text-white">
                ${order.total.toLocaleString('es-CO')}
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <div className="text-xs text-green-600 dark:text-green-400 mb-1">Pagado</div>
              <div className="text-lg font-bold text-green-600 dark:text-green-400">
                ${totalPaid.toLocaleString('es-CO')}
              </div>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
              <div className="text-xs text-orange-600 dark:text-orange-400 mb-1">Pendiente</div>
              <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
                ${pendingAmount.toLocaleString('es-CO')}
              </div>
            </div>
          </div>

          {/* Saldo disponible en caja */}
          {cashBox && (
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">Saldo disponible en caja</div>
                  <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                    ${cashBox.currentBalance.toLocaleString('es-CO')}
                  </div>
                </div>
                <Building2 className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          )}

          {/* Formulario de pago */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Monto a Pagar *
              </label>
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                min="0.01"
                max={pendingAmount}
                step="0.01"
                required
                className="w-full px-4 py-2 text-sm border border-gray-300 dark:border-[rgba(255,255,255,0.06)] rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Máximo: ${pendingAmount.toLocaleString('es-CO')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Método de Pago *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['cash', 'transfer', 'check', 'credit_card'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`p-3 rounded-lg border-2 transition-colors ${
                      paymentMethod === method
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                        : 'border-gray-200 dark:border-[rgba(255,255,255,0.06)] hover:border-gray-300'
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {method === 'cash' && 'Efectivo'}
                      {method === 'transfer' && 'Transferencia'}
                      {method === 'check' && 'Cheque'}
                      {method === 'credit_card' && 'Tarjeta'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Fecha de Pago *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-[rgba(255,255,255,0.06)] rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {(paymentMethod === 'transfer' || paymentMethod === 'check') && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Número de Referencia
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Número de transferencia o cheque"
                  className="w-full px-4 py-2 text-sm border border-gray-300 dark:border-[rgba(255,255,255,0.06)] rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Descripción (opcional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Notas adicionales sobre el pago"
                className="w-full px-4 py-2 text-sm border border-gray-300 dark:border-[rgba(255,255,255,0.06)] rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
              />
            </div>

            {/* Historial de pagos */}
            {paymentHistory.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Historial de Pagos
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {paymentHistory.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#1F1F1F] rounded-lg"
                    >
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          ${payment.amount.toLocaleString('es-CO')}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(payment.paymentDate).toLocaleDateString('es-CO')} - {payment.paymentMethod}
                        </div>
                      </div>
                      {payment.referenceNumber && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Ref: {payment.referenceNumber}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || paymentAmount <= 0 || paymentAmount > pendingAmount}
                className="flex-1 text-white"
                style={{ backgroundColor: 'var(--sidebar-orange)' }}
              >
                {isSubmitting ? 'Registrando...' : 'Registrar Pago'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

