// API de autenticación para usuarios de negocios

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    console.log('🔐 Login attempt:', { email, passwordLength: password?.length });

    if (!email || !password) {
      console.error('❌ Missing email or password');
      return NextResponse.json(
        { error: 'Email y contraseña son requeridos' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const normalizedEmail = email.toLowerCase().trim();
    
    console.log('📧 Normalized email:', normalizedEmail);
    console.log('🔑 Using service role key:', !!process.env.SUPABASE_SERVICE_ROLE_KEY);

    // Buscar usuario (usando cliente del servidor que puede leer todos los usuarios)
    // Intentar primero con .single(), si falla, usar array
    let user = null;
    const { data: singleUser, error: singleError } = await supabase
      .from('users')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('is_active', true)
      .single();

    console.log('🔍 Single query result:', { 
      found: !!singleUser, 
      error: singleError?.message,
      errorCode: singleError?.code 
    });

    if (singleError) {
      // Si falla con .single(), intentar sin él
      if (singleError.code === 'PGRST116') {
        console.log('⚠️ Single query returned no rows, trying array query...');
        const { data: users, error: arrayError } = await supabase
          .from('users')
          .select('*')
          .eq('email', normalizedEmail)
          .eq('is_active', true);
        
        console.log('🔍 Array query result:', { 
          count: users?.length || 0, 
          error: arrayError?.message 
        });
        
        if (arrayError || !users || users.length === 0) {
          console.error('❌ Usuario no encontrado:', normalizedEmail, arrayError);
          return NextResponse.json(
            { error: 'Credenciales inválidas' },
            { status: 401 }
          );
        }
        
        user = users[0];
        console.log('✅ Usuario encontrado (array query):', { 
          id: user.id, 
          email: user.email,
          business_id: user.business_id 
        });
      } else {
        console.error('❌ Error buscando usuario:', singleError);
        return NextResponse.json(
          { error: 'Credenciales inválidas', details: singleError.message },
          { status: 401 }
        );
      }
    } else {
      user = singleUser;
      console.log('✅ Usuario encontrado (single query):', { 
        id: user?.id, 
        email: user?.email,
        business_id: user?.business_id 
      });
    }

    if (!user) {
      console.error('❌ Usuario es null después de la búsqueda');
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    // Validar que el usuario pertenezca a un negocio activo
    if (!user.business_id) {
      console.error('❌ Usuario sin business_id:', normalizedEmail);
      return NextResponse.json(
        { error: 'Usuario no asociado a un negocio. Contacta al administrador.' },
        { status: 403 }
      );
    }

    // Verificar que el negocio esté activo
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('id, name, status')
      .eq('id', user.business_id)
      .single();

    if (businessError || !business) {
      console.error('❌ Negocio no encontrado:', user.business_id, businessError);
      return NextResponse.json(
        { error: 'Negocio no encontrado. Contacta al administrador.' },
        { status: 403 }
      );
    }

    if (business.status !== 'active') {
      console.error('❌ Negocio inactivo:', business.status);
      return NextResponse.json(
        { error: `Tu negocio está ${business.status === 'suspended' ? 'suspendido' : 'inactivo'}. Contacta al administrador.` },
        { status: 403 }
      );
    }

    // Verificar que el negocio tenga suscripción activa
    const { data: subscription, error: subscriptionError } = await supabase
      .from('business_subscriptions')
      .select('id, status')
      .eq('business_id', user.business_id)
      .eq('status', 'active')
      .maybeSingle();

    if (subscriptionError) {
      console.error('❌ Error verificando suscripción:', user.business_id, subscriptionError);
      // Si hay un error técnico, permitir el login pero registrar el error
      console.warn('⚠️ Error técnico verificando suscripción, permitiendo login');
    } else if (!subscription) {
      console.error('❌ Sin suscripción activa:', user.business_id);
      return NextResponse.json(
        { error: 'Tu negocio no tiene una suscripción activa. Contacta al administrador.' },
        { status: 403 }
      );
    }

    console.log('✅ Validaciones de negocio pasadas:', {
      businessId: user.business_id,
      businessName: business.name,
      subscriptionId: subscription.id
    });

    // Normalizar contraseña (trim para eliminar espacios)
    const normalizedPassword = password.trim();
    const dbPassword = user.password?.trim() || '';

    // Verificar contraseña (en producción usar bcrypt)
    console.log('🔐 Verificando contraseña...', {
      dbPasswordLength: dbPassword.length,
      receivedPasswordLength: normalizedPassword.length,
      dbPasswordPreview: dbPassword.substring(0, 5) + '...',
      receivedPasswordPreview: normalizedPassword.substring(0, 5) + '...',
      passwordsMatch: dbPassword === normalizedPassword
    });

    if (dbPassword !== normalizedPassword) {
      console.error('❌ Contraseña incorrecta para:', normalizedEmail);
      console.error('   Password en BD:', `"${dbPassword}" (length: ${dbPassword.length})`);
      console.error('   Password recibida:', `"${normalizedPassword}" (length: ${normalizedPassword.length})`);
      console.error('   Comparación byte a byte:', {
        dbBytes: Array.from(dbPassword).map(c => c.charCodeAt(0)),
        receivedBytes: Array.from(normalizedPassword).map(c => c.charCodeAt(0))
      });
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    console.log('✅ Contraseña correcta');

    // Actualizar último login
    await supabase
      .from('users')
      .update({ 
        last_login: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);

    // Crear sesión (usando cookies)
    const cookieStore = await cookies();
    cookieStore.set('zonat_user', JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      business_id: user.business_id,
      permissions: user.permissions || [],
      isActive: user.is_active,
      lastLogin: user.last_login,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 días
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        business_id: user.business_id,
        permissions: user.permissions || []
      }
    });
  } catch (error: any) {
    console.error('Error en login:', error);
    return NextResponse.json(
      { error: 'Error al iniciar sesión', details: error.message },
      { status: 500 }
    );
  }
}
