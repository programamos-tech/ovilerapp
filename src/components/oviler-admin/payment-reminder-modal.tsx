'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar, CreditCard, Sparkles, X } from 'lucide-react';

interface PaymentReminderModalProps {
  businessName: string;
  nextPaymentDate: string;
  planName: string;
  planPrice: number;
  isOpen: boolean;
  onClose: () => void;
  onUpdatePayment?: () => Promise<void>;
}

export function PaymentReminderModal({
  businessName,
  nextPaymentDate,
  planName,
  planPrice,
  isOpen,
  onClose,
  onUpdatePayment
}: PaymentReminderModalProps) {
  const [updating, setUpdating] = useState(false);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getDaysUntilPayment = () => {
    const today = new Date();
    const paymentDate = new Date(nextPaymentDate);
    const diffTime = paymentDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const daysUntil = getDaysUntilPayment();

  const handleUpdatePayment = async () => {
    if (onUpdatePayment) {
      setUpdating(true);
      try {
        await onUpdatePayment();
        onClose();
      } catch (error) {
        console.error('Error updating payment:', error);
      } finally {
        setUpdating(false);
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md rounded-2xl border-0 shadow-2xl overflow-hidden p-0">
        {/* Header con gradiente */}
        <div 
          className="relative px-6 pt-6 pb-4"
          style={{
            background: 'linear-gradient(135deg, #5CA9F5 0%, #3C7DC2 100%)'
          }}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-white text-xl font-bold" style={{ fontFamily: 'var(--font-inter)' }}>
                Recordatorio de Pago
              </DialogTitle>
              <DialogDescription className="text-white/90 text-sm mt-1">
                Plan {planName}
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Contenido */}
        <div className="px-6 py-4 space-y-4" style={{ fontFamily: 'var(--font-inter)' }}>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
            <p className="text-gray-700 text-sm leading-relaxed">
              Hola <span className="font-semibold">{businessName}</span>, 
              {daysUntil > 0 ? (
                <>
                  {' '}se acerca tu día de pago de mantenimiento.{' '}
                  <span className="font-semibold text-[#5CA9F5]">
                    Faltan {daysUntil} {daysUntil === 1 ? 'día' : 'días'}
                  </span>
                  {' '}para mantener tu plan activo.
                </>
              ) : daysUntil === 0 ? (
                <>
                  {' '}hoy es tu día de pago de mantenimiento. 
                  <span className="font-semibold text-[#5CA9F5]">¡Ponte al día!</span>
                </>
              ) : (
                <>
                  {' '}tu pago de mantenimiento está{' '}
                  <span className="font-semibold text-orange-600">
                    {Math.abs(daysUntil)} {Math.abs(daysUntil) === 1 ? 'día vencido' : 'días vencidos'}
                  </span>
                  .{' '}
                  <span className="font-semibold text-[#5CA9F5]">¡Ponte al día!</span>
                </>
              )}
            </p>
          </div>

          {/* Información del pago */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">Fecha de pago</span>
              </div>
              <span className="font-semibold text-gray-900">
                {formatDate(nextPaymentDate)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 text-gray-600">
                <CreditCard className="w-4 h-4" />
                <span className="text-sm">Monto a pagar</span>
              </div>
              <span className="font-semibold text-gray-900">
                {formatCurrency(planPrice)}
              </span>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 rounded-full"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              Recordar después
            </Button>
            <Button
              onClick={handleUpdatePayment}
              disabled={updating}
              className="flex-1 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ 
                backgroundColor: '#5CA9F5',
                fontFamily: 'var(--font-inter)'
              }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = '#3C7DC2';
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = '#5CA9F5';
                }
              }}
            >
              {updating ? 'Actualizando...' : 'Ponerse al día'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


