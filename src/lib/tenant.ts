// Utilidades para manejo del contexto del tenant (business)

import { createClient } from '@/lib/supabase/server';
import { SubscriptionPlan, BusinessSubscription } from '@/types/multitenant';

/**
 * Obtiene el business_id del usuario actual
 */
export async function getCurrentBusinessId(): Promise<string | null> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  // Obtener el business_id del usuario
  const { data: userData } = await supabase
    .from('users')
    .select('business_id')
    .eq('id', user.id)
    .single();

  return userData?.business_id || null;
}

/**
 * Obtiene la suscripción activa de un negocio
 */
export async function getBusinessSubscription(businessId: string): Promise<BusinessSubscription | null> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('business_subscriptions')
    .select(`
      *,
      plan:subscription_plans(*)
    `)
    .eq('business_id', businessId)
    .eq('status', 'active')
    .single();

  return data;
}

/**
 * Valida si un negocio puede agregar más productos según su plan
 */
export async function canAddProducts(businessId: string, count: number = 1): Promise<{
  allowed: boolean;
  current: number;
  limit: number;
  message?: string;
}> {
  const supabase = await createClient();

  // Obtener el plan actual
  const subscription = await getBusinessSubscription(businessId);

  if (!subscription || !subscription.plan) {
    return {
      allowed: false,
      current: 0,
      limit: 0,
      message: 'No hay suscripción activa'
    };
  }

  // Contar productos actuales
  const { count: currentProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', businessId);

  const current = currentProducts || 0;
  const limit = (subscription.plan as SubscriptionPlan).max_products;
  const allowed = (current + count) <= limit;

  return {
    allowed,
    current,
    limit,
    message: allowed ? undefined : `Has alcanzado el límite de ${limit} productos de tu plan`
  };
}

/**
 * Valida si un negocio puede agregar más usuarios según su plan
 */
export async function canAddUsers(businessId: string, count: number = 1): Promise<{
  allowed: boolean;
  current: number;
  limit: number;
  message?: string;
}> {
  const supabase = await createClient();

  // Obtener el plan actual
  const subscription = await getBusinessSubscription(businessId);

  if (!subscription || !subscription.plan) {
    return {
      allowed: false,
      current: 0,
      limit: 0,
      message: 'No hay suscripción activa'
    };
  }

  // Contar usuarios actuales
  const { count: currentUsers } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', businessId);

  const current = currentUsers || 0;
  const limit = (subscription.plan as SubscriptionPlan).max_users;
  const allowed = (current + count) <= limit;

  return {
    allowed,
    current,
    limit,
    message: allowed ? undefined : `Has alcanzado el límite de ${limit} usuarios de tu plan`
  };
}

/**
 * Obtiene las estadísticas de uso de un negocio
 */
export async function getBusinessUsage(businessId: string) {
  const supabase = await createClient();

  const [
    { count: totalProducts },
    { count: totalUsers },
    { count: totalSales },
    { count: totalClients }
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('business_id', businessId),
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('business_id', businessId),
    supabase.from('sales').select('*', { count: 'exact', head: true }).eq('business_id', businessId),
    supabase.from('clients').select('*', { count: 'exact', head: true }).eq('business_id', businessId)
  ]);

  return {
    totalProducts: totalProducts || 0,
    totalUsers: totalUsers || 0,
    totalSales: totalSales || 0,
    totalClients: totalClients || 0
  };
}
