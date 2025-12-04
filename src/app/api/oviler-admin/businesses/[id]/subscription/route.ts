// API para actualizar la suscripción de un negocio

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// PATCH /api/oviler-admin/businesses/[id]/subscription - Actualizar suscripción
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const body = await request.json();

    const { mark_as_paid, next_payment_date } = body;

    // Obtener la suscripción activa del negocio
    const { data: subscription, error: subError } = await supabase
      .from('business_subscriptions')
      .select('*')
      .eq('business_id', id)
      .eq('status', 'active')
      .single();

    if (subError || !subscription) {
      return NextResponse.json(
        { error: 'Suscripción no encontrada' },
        { status: 404 }
      );
    }

    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    // Si se marca como pagado, calcular la próxima fecha de pago (30 días después)
    if (mark_as_paid) {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 30);
      updateData.next_payment_date = nextDate.toISOString();
    }

    // Si se proporciona una fecha específica
    if (next_payment_date) {
      updateData.next_payment_date = next_payment_date;
    }

    const { data: updatedSubscription, error } = await supabase
      .from('business_subscriptions')
      .update(updateData)
      .eq('id', subscription.id)
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json(updatedSubscription);
  } catch (error: any) {
    console.error('Error updating subscription:', error);
    return NextResponse.json(
      { error: 'Error al actualizar suscripción', details: error.message },
      { status: 500 }
    );
  }
}


