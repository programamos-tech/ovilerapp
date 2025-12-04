// API para obtener planes de suscripción

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/oviler-admin/plans - Listar todos los planes
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: plans, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price_cop', { ascending: true });

    if (error) throw error;

    return NextResponse.json(plans || []);
  } catch (error: any) {
    console.error('Error fetching plans:', error);
    return NextResponse.json(
      { error: 'Error al obtener planes', details: error.message },
      { status: 500 }
    );
  }
}
