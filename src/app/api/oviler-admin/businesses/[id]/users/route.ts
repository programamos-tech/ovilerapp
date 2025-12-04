// API para crear usuarios para un negocio específico

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/oviler-admin/businesses/[id]/users - Crear usuario para un negocio
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: businessId } = await params;
    const supabase = await createClient();
    const body = await request.json();

    const { name, email, password, role } = body;

    // Validar campos requeridos
    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Nombre, email, contraseña y rol son requeridos' },
        { status: 400 }
      );
    }

    // Verificar que el negocio existe
    const { data: business } = await supabase
      .from('businesses')
      .select('id')
      .eq('id', businessId)
      .single();

    if (!business) {
      return NextResponse.json(
        { error: 'Negocio no encontrado' },
        { status: 404 }
      );
    }

    // Verificar límite de usuarios
    const { data: subscription } = await supabase
      .from('business_subscriptions')
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .eq('business_id', businessId)
      .eq('status', 'active')
      .single();

    if (!subscription || !subscription.plan) {
      return NextResponse.json(
        { error: 'No hay suscripción activa para este negocio' },
        { status: 400 }
      );
    }

    const { count: currentUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId);

    if ((currentUsers || 0) >= subscription.plan.max_users) {
      return NextResponse.json(
        {
          error: `El negocio ha alcanzado el límite de ${subscription.plan.max_users} usuarios de su plan`
        },
        { status: 400 }
      );
    }

    // Verificar que el email no exista (normalizar a minúsculas)
    const normalizedEmail = email.toLowerCase().trim();
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { error: 'Ya existe un usuario con ese email' },
        { status: 400 }
      );
    }

    // Crear el usuario (normalizar email a minúsculas)
    const { data: user, error: userError } = await supabase
      .from('users')
      .insert({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: password.trim(), // NOTA: En producción deberías hashear la contraseña
        role,
        business_id: businessId,
        is_active: true,
        permissions: []
      })
      .select()
      .single();

    if (userError) throw userError;

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Error al crear usuario', details: error.message },
      { status: 500 }
    );
  }
}

// GET /api/oviler-admin/businesses/[id]/users - Listar usuarios de un negocio
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: businessId } = await params;
    const supabase = await createClient();

    const { data: users, error } = await supabase
      .from('users')
      .select('id, name, email, role, is_active, created_at, last_login')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json(users || []);
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Error al obtener usuarios', details: error.message },
      { status: 500 }
    );
  }
}
