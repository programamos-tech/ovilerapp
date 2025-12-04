// API para obtener sesión actual del super-admin

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const adminId = cookieStore.get('oviler_super_admin')?.value;

    if (!adminId) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    const supabase = await createClient();

    const { data: admin, error } = await supabase
      .from('super_admins')
      .select('id, name, email, is_active, last_login')
      .eq('id', adminId)
      .eq('is_active', true)
      .single();

    if (error || !admin) {
      // Limpiar cookie inválida
      cookieStore.delete('oviler_super_admin');
      return NextResponse.json(
        { error: 'Sesión inválida' },
        { status: 401 }
      );
    }

    return NextResponse.json({ admin });
  } catch (error: any) {
    console.error('Error obteniendo sesión super-admin:', error);
    return NextResponse.json(
      { error: 'Error al obtener sesión', details: error.message },
      { status: 500 }
    );
  }
}
