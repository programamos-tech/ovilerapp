'use server';

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const userCookie = cookieStore.get('zonat_user');

    if (!userCookie) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    const sessionUser = JSON.parse(userCookie.value);
    const requestedId = params.id;

    if (!sessionUser?.business_id || sessionUser.business_id !== requestedId) {
      return NextResponse.json(
        { error: 'No tienes acceso a este negocio' },
        { status: 403 }
      );
    }

    const supabase = await createClient();

    const { data: business, error } = await supabase
      .from('businesses')
      .select(
        `
          *,
          subscription:business_subscriptions(
            *,
            plan:subscription_plans(*)
          )
        `
      )
      .eq('id', requestedId)
      .order('created_at', { referencedTable: 'business_subscriptions', ascending: false })
      .limit(1)
      .single();

    if (error) throw error;

    return NextResponse.json(business);
  } catch (error: any) {
    console.error('Error fetching business info:', error);
    return NextResponse.json(
      { error: 'Error al obtener el negocio', details: error.message },
      { status: 500 }
    );
  }
}


