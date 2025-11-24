'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  X, 
  Receipt, 
  User, 
  Calendar, 
  CreditCard, 
  AlertTriangle,
  Download,
  DollarSign,
  Package,
  Eye
} from 'lucide-react'
import { Sale, CompanyConfig, Client } from '@/types'
import { CompanyService } from '@/lib/company-service'
import { InvoiceTemplate } from './invoice-template'

interface SaleDetailModalProps {
  isOpen: boolean
  onClose: () => void
  sale: Sale | null
  onCancel?: (saleId: string, reason: string) => Promise<{ success: boolean, totalRefund?: number }>
  onPrint?: (sale: Sale) => void
  onFinalizeDraft?: (saleId: string) => Promise<void>
}

export default function SaleDetailModal({ 
  isOpen, 
  onClose, 
  sale, 
  onCancel,
  onPrint,
  onFinalizeDraft
}: SaleDetailModalProps) {
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)
  const [companyConfig, setCompanyConfig] = useState<CompanyConfig | null>(null)
  const [clientData, setClientData] = useState<Client | null>(null)
  const [isLoadingPrint, setIsLoadingPrint] = useState(false)
  const [cancelSuccessMessage, setCancelSuccessMessage] = useState<string | null>(null)
  const [isFinalizing, setIsFinalizing] = useState(false)
  const cancelFormRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (showCancelForm && cancelFormRef.current) {
      cancelFormRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [showCancelForm])

  // Cargar configuración de empresa cuando se abre el modal
  useEffect(() => {
    if (isOpen && sale) {
      const loadCompanyConfig = async () => {
        try {
          let config = await CompanyService.getCompanyConfig()
          if (!config) {
            // Si no existe configuración, crear la por defecto
            config = await CompanyService.initializeDefaultConfig()
          }
          setCompanyConfig(config)
        } catch (error) {
      // Error silencioso en producción
        }
      }
      
      loadCompanyConfig()
    }
  }, [isOpen, sale])

  // Limpiar mensaje de confirmación cuando la venta se anula
  useEffect(() => {

    if (sale?.status === 'cancelled') {
      setShowCancelForm(false)
      setCancelReason('')
      setCancelSuccessMessage(null)
    }
  }, [sale?.status])

  if (!isOpen || !sale) return null

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const generateInvoiceNumber = (sale: Sale) => {
    return `#${sale.invoiceNumber?.toString().padStart(3, '0') || '000'}`
  }

  const getInvoiceNumber = (sale: Sale) => {
    // Si invoiceNumber ya incluye #, devolverlo tal como está
    if (sale.invoiceNumber?.toString().startsWith('#')) {
      return sale.invoiceNumber.toString()
    }
    // Si no incluye #, agregarlo
    return `#${sale.invoiceNumber?.toString().padStart(3, '0') || '000'}`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completada'
      case 'pending':
        return 'Pendiente'
      case 'cancelled':
        return 'Cancelada'
      default:
        return status
    }
  }

  const getPaymentMethodColor = (method: string) => {
    switch (method) {
      case 'cash':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'credit':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'transfer':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'warranty':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'mixed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash':
        return 'Efectivo/Contado'
      case 'credit':
        return 'Crédito'
      case 'transfer':
        return 'Transferencia'
      case 'warranty':
        return 'Garantía'
      case 'mixed':
        return 'Mixto'
      default:
        return method
    }
  }

  const handleShowCancelForm = () => {
    setShowCancelForm(true)
      setCancelReason('')
    setCancelSuccessMessage(null)
  }

  const handleCancel = async () => {
    if (!cancelReason.trim() || !onCancel) return

    // Validar que el motivo tenga al menos 10 caracteres
    if (cancelReason.trim().length < 10) {
      setCancelSuccessMessage('⚠️ El motivo de anulación debe tener al menos 10 caracteres para mayor claridad. Por favor, proporciona una descripción más detallada.')
      return
    }

    setIsCancelling(true)
    setCancelSuccessMessage(null)
    try {
      const result = await onCancel(sale.id, cancelReason)
      
      // Mostrar mensaje de confirmación con información del reembolso
      if (result && result.totalRefund && result.totalRefund > 0) {
        setCancelSuccessMessage(`Venta anulada exitosamente.\n\nReembolso total: $${result.totalRefund.toLocaleString()}\nProductos devueltos al stock\nCrédito y abonos anulados`)
      } else {
        setCancelSuccessMessage('Venta anulada exitosamente.\n\nProductos devueltos al stock')
      }
      
      // Cerrar solo el formulario de anulación después de 3 segundos
      setTimeout(() => {
      setShowCancelForm(false)
        setCancelReason('')
        setCancelSuccessMessage(null)
        // NO cerrar el modal, mantenerlo abierto para ver el resultado
      }, 3000)
    } catch (error) {
      // Error silencioso en producción
      setCancelSuccessMessage('Error al anular la venta. Por favor, inténtalo de nuevo.')
    } finally {
      setIsCancelling(false)
    }
  }

  const handleFinalizeDraft = async () => {
    if (!sale || !onFinalizeDraft) return
    
    setIsFinalizing(true)
    try {
      await onFinalizeDraft(sale.id)
      // Cerrar el modal después de facturar
      onClose()
    } catch (error) {
      // Error silencioso en producción
      alert('Error al facturar el borrador')
    } finally {
      setIsFinalizing(false)
    }
  }

  const handlePrint = async () => {
    if (!sale) {
      return
    }

    // Usar valores por defecto si no hay configuración de empresa
    const defaultCompanyConfig = {
      id: 'default',
      name: 'Oviler',
      nit: '901000000-0',
      address: 'Calle 20 #22-02, Sincelejo, Sucre',
      phone: '+57 300 206 1711',
      email: 'contacto@oviler.com',
      logo: '/oviler-logo.svg',
      dianResolution: undefined,
      numberingRange: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const config = companyConfig || defaultCompanyConfig

    setIsLoadingPrint(true)
    
    try {
      // Crear datos del cliente (usar datos de la venta o valores por defecto)
      const client: Client = {
        id: sale.clientId,
        name: sale.clientName,
        email: 'N/A',
        phone: 'N/A',
        document: 'N/A',
        address: 'N/A',
        city: 'N/A',
        state: 'N/A',
        type: 'consumidor_final',
        creditLimit: 0,
        currentDebt: 0,
        status: 'active',
        nit: 'N/A',
        createdAt: sale.createdAt
      }

      // Crear ventana de impresión
      const printWindow = window.open('', '_blank')
      if (!printWindow) {
        alert('No se pudo abrir la ventana de impresión. Verifica que los pop-ups estén habilitados.')
        return
      }

      // Generar HTML de la factura
      const invoiceHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Factura ${sale.invoiceNumber}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 0; 
              padding: 20px; 
              color: #000; 
              background: #fff;
            }
            .invoice-template { 
              max-width: 800px; 
              margin: 0 auto; 
            }
            .header { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 30px; 
              border-bottom: 2px solid #000; 
              padding-bottom: 20px; 
            }
            .company-info h1 { 
              font-size: 24px; 
              margin: 0 0 10px 0; 
            }
            .company-info p { 
              margin: 2px 0; 
              font-size: 12px; 
            }
            .invoice-info { 
              text-align: right; 
            }
            .invoice-info h2 { 
              font-size: 20px; 
              margin: 0 0 15px 0; 
            }
            .invoice-info p { 
              margin: 2px 0; 
              font-size: 12px; 
            }
            .section { 
              margin-bottom: 25px; 
            }
            .section h3 { 
              font-size: 16px; 
              margin-bottom: 10px; 
              border-bottom: 1px solid #ccc; 
              padding-bottom: 5px; 
            }
            .client-info { 
              display: grid; 
              grid-template-columns: 1fr 1fr; 
              gap: 20px; 
            }
            .client-info p { 
              margin: 3px 0; 
              font-size: 12px; 
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-bottom: 20px; 
            }
            th, td { 
              border: 1px solid #000; 
              padding: 8px; 
              text-align: left; 
              font-size: 12px; 
            }
            th { 
              background-color: #f0f0f0; 
              font-weight: bold; 
            }
            .summary { 
              display: flex; 
              justify-content: flex-end; 
            }
            .summary-box { 
              width: 300px; 
              border: 1px solid #000; 
              padding: 15px; 
            }
            .summary h3 { 
              margin: 0 0 10px 0; 
              font-size: 14px; 
            }
            .summary-row { 
              display: flex; 
              justify-content: space-between; 
              margin: 5px 0; 
              font-size: 12px; 
            }
            .total-row { 
              border-top: 2px solid #000; 
              padding-top: 10px; 
              font-weight: bold; 
              font-size: 14px; 
            }
            .footer { 
              border-top: 2px solid #000; 
              padding-top: 15px; 
              text-align: center; 
              font-size: 11px; 
              color: #666; 
            }
            @media print {
              body { margin: 0; padding: 10px; }
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="invoice-template">
            <!-- Header -->
            <div class="header">
              <div class="company-info">
                <h1>${config.name}</h1>
                <p><strong>NIT:</strong> ${config.nit}</p>
                <p><strong>Dirección:</strong> ${config.address}</p>
                <p><strong>Teléfono:</strong> ${config.phone}</p>
                <p><strong>Email:</strong> ${config.email}</p>
                ${config.dianResolution ? `<p><strong>${config.dianResolution}</strong></p>` : ''}
                ${config.numberingRange ? `<p><strong>Rango autorizado:</strong> ${config.numberingRange}</p>` : ''}
              </div>
              <div class="invoice-info">
                <h2>FACTURA DE VENTA</h2>
                <p><strong>No. Factura:</strong> ${sale.invoiceNumber}</p>
                <p><strong>Fecha:</strong> ${new Date(sale.createdAt).toLocaleDateString('es-CO')}</p>
                <p><strong>Hora:</strong> ${new Date(sale.createdAt).toLocaleTimeString('es-CO')}</p>
              </div>
            </div>

            <!-- Información del Cliente -->
            <div class="section">
              <h3>INFORMACIÓN DEL CLIENTE</h3>
              <div class="client-info">
                <div>
                  <p><strong>Nombre:</strong> ${client.name}</p>
                  <p><strong>NIT:</strong> ${client.nit || 'N/A'}</p>
                  <p><strong>Email:</strong> ${client.email || 'N/A'}</p>
                </div>
                <div>
                  <p><strong>Teléfono:</strong> ${client.phone || 'N/A'}</p>
                  <p><strong>Dirección:</strong> ${client.address || 'N/A'}</p>
                  <p><strong>Tipo:</strong> ${client.type === 'mayorista' ? 'Mayorista' : client.type === 'minorista' ? 'Minorista' : 'Consumidor Final'}</p>
                </div>
              </div>
            </div>

            <!-- Productos -->
            <div class="section">
              <h3>DETALLE DE PRODUCTOS</h3>
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th style="text-align: center;">Cantidad</th>
                    <th style="text-align: right;">Precio Unit.</th>
                    <th style="text-align: center;">Descuento</th>
                    <th style="text-align: right;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${sale.items.map(item => {
                    const baseTotal = item.quantity * item.unitPrice
                    const discountAmount = item.discountType === 'percentage' 
                      ? (baseTotal * (item.discount || 0)) / 100 
                      : (item.discount || 0)
                    const subtotalAfterDiscount = Math.max(0, baseTotal - discountAmount)
                    
                    return `
                      <tr>
                        <td>
                          <div style="font-weight: bold;">${item.productName}</div>
                          <div style="font-size: 10px; color: #666;">Ref: ${item.productReferenceCode || 'N/A'}</div>
                        </td>
                        <td style="text-align: center;">${item.quantity}</td>
                        <td style="text-align: right;">${formatCurrency(item.unitPrice)}</td>
                        <td style="text-align: center; color: #d32f2f;">
                          ${item.discount && item.discount > 0 
                            ? (item.discountType === 'percentage' ? `${item.discount}%` : formatCurrency(item.discount))
                            : '-'
                          }
                        </td>
                        <td style="text-align: right; font-weight: bold;">${formatCurrency(subtotalAfterDiscount)}</td>
                      </tr>
                    `
                  }).join('')}
                </tbody>
              </table>
            </div>

            <!-- Resumen Financiero -->
            <div class="summary">
              <div class="summary-box">
                <h3>RESUMEN FINANCIERO</h3>
                <div class="summary-row">
                  <span>Subtotal de productos:</span>
                  <span>${formatCurrency(sale.items.reduce((sum, item) => {
                    const baseTotal = item.quantity * item.unitPrice
                    const discountAmount = item.discountType === 'percentage' 
                      ? (baseTotal * (item.discount || 0)) / 100 
                      : (item.discount || 0)
                    return sum + Math.max(0, baseTotal - discountAmount)
                  }, 0))}</span>
                </div>
                ${sale.discount && sale.discount > 0.001 ? `
                  <div class="summary-row" style="color: #d32f2f;">
                    <span>Descuento por total:</span>
                    <span>${sale.discountType === 'percentage' ? `-${sale.discount}%` : `-${formatCurrency(sale.discount)}`}</span>
                  </div>
                ` : ''}
                <div class="summary-row" style="border-top: 1px solid #ccc; padding-top: 5px;">
                  <span>Subtotal después de descuentos:</span>
                  <span>${formatCurrency(sale.subtotal)}</span>
                </div>
                ${sale.tax && sale.tax > 0 ? `
                  <div class="summary-row" style="color: #1976d2;">
                    <span>IVA (19%):</span>
                    <span>${formatCurrency(sale.tax)}</span>
                  </div>
                ` : ''}
                <div class="summary-row total-row">
                  <span>TOTAL:</span>
                  <span>${formatCurrency(sale.total)}</span>
                </div>
              </div>
            </div>

            <!-- Información Adicional -->
            <div class="section">
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; font-size: 12px;">
                <div>
                  <p><strong>Método de Pago:</strong> ${sale.paymentMethod === 'cash' ? 'Efectivo/Contado' : sale.paymentMethod === 'credit' ? 'Crédito' : sale.paymentMethod === 'transfer' ? 'Transferencia' : sale.paymentMethod === 'warranty' ? 'Garantía' : 'Mixto'}</p>
                  <p><strong>Estado:</strong> ${sale.status === 'completed' ? 'Completada' : sale.status === 'pending' ? 'Pendiente' : 'Anulada'}</p>
                </div>
                <div>
                  <p><strong>Vendedor:</strong> ${sale.sellerName || 'No especificado'}</p>
                  ${sale.sellerEmail ? `<p><strong>Email Vendedor:</strong> ${sale.sellerEmail}</p>` : ''}
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div class="footer">
              <p>Esta factura cumple con los requisitos legales establecidos por la DIAN</p>
              <p>Gracias por su compra - ${config.name}</p>
            </div>
          </div>
        </body>
        </html>
      `

      // Escribir el HTML en la ventana
      printWindow.document.write(invoiceHTML)
      printWindow.document.close()

      // Esperar a que se cargue y luego imprimir
      printWindow.onload = () => {
    setTimeout(() => {
          printWindow.print()
          printWindow.close()
        }, 500)
      }

    } catch (error) {
      // Error silencioso en producción
      alert('Error al generar la factura. Intenta nuevamente.')
    } finally {
      setIsLoadingPrint(false)
    }
  }

  return (
    <div className="fixed inset-0 xl:left-64 bg-white/70 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{ fontFamily: 'var(--font-inter)' }}>
      <div className="bg-white dark:bg-[#1A1A1A] rounded-none xl:rounded-2xl shadow-2xl w-full h-full xl:h-[calc(98vh-4rem)] xl:w-[calc(100vw-18rem)] xl:max-h-[calc(98vh-4rem)] xl:max-w-[calc(100vw-18rem)] flex flex-col border-0 xl:border border-gray-200 dark:border-[rgba(255,255,255,0.06)] overflow-hidden" style={{ fontFamily: 'var(--font-inter)' }}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-3 md:p-4 border-b border-gray-200 dark:border-[rgba(255,255,255,0.06)] flex-shrink-0" style={{ backgroundColor: 'rgba(92, 156, 124, 0.1)' }}>
          <div className="flex items-center space-x-3">
            <Receipt className="h-6 w-6" style={{ color: 'var(--sidebar-orange)' }} />
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Detalle de Venta</h2>
              <p className="text-xs md:text-sm" style={{ color: 'var(--sidebar-orange)' }}>{getInvoiceNumber(sale)}</p>
            </div>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            disabled={isCancelling}
            className="h-8 w-8 p-0 hover:bg-gray-200 dark:hover:bg-[#1F1F1F] text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Mensaje de confirmación de anulación */}
        {cancelSuccessMessage && (
          <div className={`mx-4 md:mx-6 mt-4 p-4 rounded-lg border-2 ${
            cancelSuccessMessage.includes('exitosamente') 
              ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800'
              : 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800'
          }`}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {cancelSuccessMessage.includes('exitosamente') ? (
                  <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                    <span className="text-white text-sm">✓</span>
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                    <span className="text-white text-sm">⚠</span>
                  </div>
                )}
              </div>
              <div className="ml-3">
                <div className={`text-sm font-medium ${
                  cancelSuccessMessage.includes('exitosamente')
                    ? 'text-green-800 dark:text-green-200'
                    : 'text-red-800 dark:text-red-200'
                }`}>
                  {cancelSuccessMessage.split('\n').map((line, index) => (
                    <div key={index} className={index === 0 ? 'font-semibold' : ''}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 md:p-4 bg-white dark:bg-[#1A1A1A]">
          {/* Información de la Venta - Single Card */}
          <Card className="bg-white dark:bg-[#1A1A1A] border-gray-200 dark:border-[rgba(255,255,255,0.06)] shadow-sm dark:shadow-[0_1px_3px_rgba(0,0,0,0.5)] mb-3 md:mb-4">
            <CardHeader className="pb-2 p-3 md:p-4">
              <CardTitle className="text-base md:text-lg text-gray-900 dark:text-white flex items-center">
                <Receipt className="h-5 w-5 mr-2" style={{ color: 'var(--sidebar-orange)' }} />
                Información de la Venta
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Columna 1: Información Básica */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <Receipt className="h-5 w-5 flex-shrink-0" style={{ color: 'var(--sidebar-orange)' }} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-600 dark:text-gray-300">Factura</div>
                      <div className="font-bold text-base truncate" style={{ color: 'var(--sidebar-orange)' }}>{getInvoiceNumber(sale)}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <User className="h-5 w-5 flex-shrink-0" style={{ color: 'var(--sidebar-orange)' }} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-600 dark:text-gray-300">Cliente</div>
                      <div className="font-semibold text-base text-gray-900 dark:text-white truncate" title={sale.clientName}>{sale.clientName}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Calendar className="h-5 w-5 flex-shrink-0" style={{ color: 'var(--sidebar-orange)' }} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-600 dark:text-gray-300">Fecha</div>
                      <div className="font-semibold text-sm text-gray-900 dark:text-white">{formatDateTime(sale.createdAt)}</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="h-5 w-5 flex items-center justify-center flex-shrink-0">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--sidebar-orange)' }}></div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-600 dark:text-gray-300">Estado</div>
                      <Badge className="mt-1 text-sm" style={{ backgroundColor: 'rgba(92, 156, 124, 0.2)', color: 'var(--sidebar-orange)' }}>
                        {getStatusLabel(sale.status)}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Columna 2: Información de Pago */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <CreditCard className="h-5 w-5 flex-shrink-0" style={{ color: 'var(--sidebar-orange)' }} />
                      <div className="text-sm font-medium text-gray-900 dark:text-white">Tipo de Pago</div>
                    </div>
                    <Badge className="text-sm" style={{ backgroundColor: 'rgba(92, 156, 124, 0.2)', color: 'var(--sidebar-orange)' }}>
                      {getPaymentMethodLabel(sale.paymentMethod)}
                    </Badge>
                  </div>
                  
                  {/* Sección de Pagos Mixtos */}
                  {sale.paymentMethod === 'mixed' && sale.payments && sale.payments.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                        Desglose de Pago Mixto
                      </div>
                      <div className="space-y-1.5">
                        {sale.payments.map((payment, index) => (
                          <div key={index} className="flex justify-between items-center py-1.5 px-2 bg-gray-50 dark:bg-[#1A1A1A] rounded border border-gray-200 dark:border-[rgba(255,255,255,0.06)]">
                            <Badge className="text-sm" style={{ backgroundColor: 'rgba(92, 156, 124, 0.2)', color: 'var(--sidebar-orange)' }}>
                              {getPaymentMethodLabel(payment.paymentType)}
                            </Badge>
                            <span className="font-medium text-sm text-gray-900 dark:text-white ml-2 flex-shrink-0">
                              ${payment.amount.toLocaleString('es-CO')}
                            </span>
                          </div>
                        ))}
                        <div className="pt-1.5 border-t border-gray-200 dark:border-[rgba(255,255,255,0.06)]">
                          <div className="flex justify-between items-center font-medium text-sm">
                            <span className="text-gray-900 dark:text-white">Total:</span>
                            <span style={{ color: 'var(--sidebar-orange)' }}>
                              ${sale.payments.reduce((sum, payment) => sum + payment.amount, 0).toLocaleString('es-CO')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Columna 3: Resumen Financiero */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <DollarSign className="h-5 w-5 flex-shrink-0" style={{ color: 'var(--sidebar-orange)' }} />
                      <div className="text-sm font-medium text-gray-900 dark:text-white">Resumen Financiero</div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-700 dark:text-gray-300">Subtotal:</span>
                        <span className="font-semibold text-sm text-gray-900 dark:text-white">
                          {formatCurrency(sale.items.reduce((sum, item) => {
                            const baseTotal = item.quantity * item.unitPrice
                            const discountAmount = item.discountType === 'percentage' 
                              ? (baseTotal * (item.discount || 0)) / 100 
                              : (item.discount || 0)
                            return sum + Math.max(0, baseTotal - discountAmount)
                          }, 0))}
                        </span>
                      </div>

                      {sale.discount && sale.discount > 0.001 && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-700 dark:text-gray-300">Descuento:</span>
                          <span className="font-semibold text-sm text-red-500">
                            {sale.discountType === 'percentage' 
                              ? `-${sale.discount}%` 
                              : `-${formatCurrency(sale.discount)}`
                            }
                          </span>
                        </div>
                      )}

                      {sale.tax && sale.tax > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-700 dark:text-gray-300">IVA (19%):</span>
                          <span className="font-semibold text-sm" style={{ color: 'var(--sidebar-orange)' }}>
                            {formatCurrency(sale.tax)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between items-center pt-2 border-t-2" style={{ borderColor: 'var(--sidebar-orange)' }}>
                        <span className="text-lg font-bold text-gray-900 dark:text-white">Total:</span>
                        <span className="text-xl font-bold" style={{ color: 'var(--sidebar-orange)' }}>
                          {formatCurrency(sale.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Products Table - Full Width */}
          <Card className="bg-white dark:bg-[#1A1A1A] border-gray-200 dark:border-[rgba(255,255,255,0.06)] shadow-sm dark:shadow-[0_1px_3px_rgba(0,0,0,0.5)]">
            <CardHeader className="pb-2 p-3 md:p-4">
              <CardTitle className="text-base md:text-lg text-gray-900 dark:text-white flex items-center">
                <Package className="h-5 w-5 mr-2" style={{ color: 'var(--sidebar-orange)' }} />
                Productos Vendidos
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-4">
              <div className="overflow-x-auto overflow-y-auto" style={{ maxHeight: 'calc(92vh - 400px)' }}>
                <table className="w-full table-auto">
                  <thead className="sticky top-0 bg-white dark:bg-[#1A1A1A] z-10">
                    <tr className="border-b border-gray-200 dark:border-[rgba(255,255,255,0.06)]">
                      <th className="text-left py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[25%]">Producto</th>
                      <th className="text-center py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[8%]">Cant.</th>
                      <th className="text-right py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[12%]">Precio Unit.</th>
                      <th className="text-center py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[10%]">Desc.</th>
                      <th className="text-right py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[12%]">Subtotal</th>
                      <th className="text-left py-3 px-3 md:px-4 font-medium text-gray-700 dark:text-gray-300 text-sm w-[15%]">Vendedor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.items.map((item, index) => {
                      const baseTotal = item.quantity * item.unitPrice
                      const discountAmount = item.discountType === 'percentage' 
                        ? (baseTotal * (item.discount || 0)) / 100 
                        : (item.discount || 0)
                      const subtotalAfterDiscount = Math.max(0, baseTotal - discountAmount)
                      
                      return (
                        <tr key={item.id} className={`border-b border-gray-200 dark:border-[rgba(255,255,255,0.06)] ${index % 2 === 0 ? 'bg-gray-50 dark:bg-[#1F1F1F]' : ''}`}>
                          <td className="py-3 px-3 md:px-4">
                          <div className="font-medium text-sm text-gray-900 dark:text-white truncate" title={item.productName}>{item.productName}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Ref: {item.productReferenceCode || 'N/A'}</div>
                          </td>
                          <td className="py-3 px-3 md:px-4 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium" style={{ backgroundColor: 'rgba(92, 156, 124, 0.2)', color: 'var(--sidebar-orange)' }}>
                              {item.quantity}
                            </span>
                          </td>
                          <td className="py-3 px-3 md:px-4 text-right text-sm text-gray-600 dark:text-gray-300">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="py-3 px-3 md:px-4 text-center">
                            {item.discount && item.discount > 0 ? (
                              <div className="flex flex-col items-center">
                                <span className="text-red-500 font-medium text-sm">
                                  {item.discountType === 'percentage' ? `${item.discount}%` : formatCurrency(item.discount)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-400 text-sm">-</span>
                            )}
                          </td>
                          <td className="py-3 px-3 md:px-4 text-right">
                            <div className="font-semibold text-sm text-gray-900 dark:text-white">
                              {formatCurrency(subtotalAfterDiscount)}
                            </div>
                          </td>
                          <td className="py-3 px-3 md:px-4">
                            <div className="text-sm text-gray-600 dark:text-gray-300 truncate" title={sale.sellerName || 'No especificado'}>
                              {sale.sellerName || 'No especificado'}
                            </div>
                        </td>
                      </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Cancel Form */}
          {showCancelForm && (
            <div ref={cancelFormRef} className="mt-4">
              <Card className="bg-white dark:bg-[#1A1A1A] border-gray-200 dark:border-[rgba(255,255,255,0.06)] shadow-sm dark:shadow-[0_1px_3px_rgba(0,0,0,0.5)]">
              <CardHeader>
                <CardTitle className="text-lg text-red-500 dark:text-red-400 flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-red-400" />
                  Anular Factura
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Motivo de anulación: <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Describa detalladamente el motivo de la anulación (mínimo 10 caracteres)..."
                    disabled={isCancelling}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[rgba(255,255,255,0.06)] rounded-md resize-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 bg-white dark:bg-[#1A1A1A] disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontFamily: 'var(--font-inter)' }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = '#EF4444'
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.2)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = ''
                      e.currentTarget.style.boxShadow = ''
                    }}
                    rows={4}
                  />
                  <div className="mt-1 text-right">
                    <span className={`text-xs ${cancelReason.length < 10 ? 'text-red-500' : 'text-gray-500'}`}>
                      {cancelReason.length}/10 caracteres mínimo
                    </span>
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <Button
                    onClick={() => setShowCancelForm(false)}
                    variant="outline"
                    disabled={isCancelling}
                    className="border border-gray-200 dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#1A1A1A] text-gray-600 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    onMouseEnter={(e) => {
                      if (!isCancelling) {
                        e.currentTarget.style.borderColor = '#EF4444'
                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCancelling) {
                        e.currentTarget.style.borderColor = ''
                        e.currentTarget.style.backgroundColor = ''
                      }
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleCancel}
                      disabled={!cancelReason.trim() || cancelReason.trim().length < 10 || isCancelling}
                      className="text-white border-0 font-medium px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ backgroundColor: '#EF4444' }}
                      onMouseEnter={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.opacity = '0.9'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.opacity = '1'
                        }
                      }}
                  >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      {isCancelling ? 'Anulando...' : 'Anular Factura'}
                  </Button>
                </div>
                
              </CardContent>
            </Card>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-2 md:p-3 border-t border-gray-200 dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#1A1A1A] flex-shrink-0 sticky bottom-0" style={{ paddingBottom: `calc(max(56px, env(safe-area-inset-bottom)) + 0.5rem)` }}>
          <div className="flex space-x-3">
            {sale.status === 'draft' && onFinalizeDraft && (
              <Button
                onClick={handleFinalizeDraft}
                disabled={isFinalizing}
                className="text-white border-0 font-medium px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: 'var(--sidebar-orange)' }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.opacity = '0.9'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.opacity = '1'
                  }
                }}
              >
                <Receipt className="h-4 w-4 mr-2" />
                {isFinalizing ? 'Facturando...' : 'Facturar'}
              </Button>
            )}
            {sale.status !== 'cancelled' && sale.status !== 'draft' && (
              <Button
                onClick={handleShowCancelForm}
                disabled={isCancelling}
                className="text-white border-0 font-medium px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#EF4444' }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.opacity = '0.9'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.opacity = '1'
                  }
                }}
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                Anular Factura
              </Button>
            )}
          </div>
          
          <div className="flex space-x-3">
            <Button
              onClick={onClose}
              disabled={isCancelling || isFinalizing}
              className="text-white font-medium px-6 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--sidebar-orange)' }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.opacity = '0.9'
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.opacity = '1'
                }
              }}
            >
              Cerrar
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}