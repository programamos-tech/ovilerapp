// API para gestión de negocios (super-admin)

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/oviler-admin/businesses - Listar todos los negocios
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: businesses, error } = await supabase
      .from('businesses')
      .select(`
        *,
        subscription:business_subscriptions(
          *,
          plan:subscription_plans(*)
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Obtener estadísticas de uso para cada negocio
    const businessesWithUsage = await Promise.all(
      (businesses || []).map(async (business) => {
        const [{ count: products }, { count: users }, { count: sales }] = await Promise.all([
          supabase
            .from('products')
            .select('*', { count: 'exact', head: true })
            .eq('business_id', business.id),
          supabase
            .from('users')
            .select('*', { count: 'exact', head: true })
            .eq('business_id', business.id),
          supabase
            .from('sales')
            .select('*', { count: 'exact', head: true })
            .eq('business_id', business.id)
        ]);

        return {
          ...business,
          usage: {
            total_products: products || 0,
            total_users: users || 0,
            total_sales: sales || 0
          }
        };
      })
    );

    return NextResponse.json(businessesWithUsage);
  } catch (error: any) {
    console.error('Error fetching businesses:', error);
    return NextResponse.json(
      { error: 'Error al obtener negocios', details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/oviler-admin/businesses - Crear nuevo negocio
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const { name, slug, logo_url, contact_email, contact_phone, address, plan_id, admin_user } = body;

    // Validar campos requeridos
    if (!name || !slug || !plan_id) {
      return NextResponse.json(
        { error: 'Nombre, slug y plan son requeridos' },
        { status: 400 }
      );
    }

    // Validar administrador inicial
    if (
      !admin_user ||
      !admin_user.name ||
      !admin_user.email ||
      !admin_user.password
    ) {
      return NextResponse.json(
        { error: 'Debes proporcionar los datos del usuario administrador (nombre, email, contraseña)' },
        { status: 400 }
      );
    }

    const adminRole = admin_user.role || 'admin';
    const adminEmail = admin_user.email.toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(adminEmail)) {
      return NextResponse.json(
        { error: 'El email del usuario administrador no es válido' },
        { status: 400 }
      );
    }

    // Verificar que no exista un usuario con ese email
    const { data: existingAdmin } = await supabase
      .from('users')
      .select('id')
      .eq('email', adminEmail)
      .maybeSingle();

    if (existingAdmin) {
      return NextResponse.json(
        { error: 'Ya existe un usuario con ese email. Usa otro email para el administrador del negocio.' },
        { status: 400 }
      );
    }

    // Validar formato de email del negocio si se proporciona
    if (contact_email) {
      const normalizedEmail = contact_email.toLowerCase().trim();
      
      if (!emailRegex.test(normalizedEmail)) {
        return NextResponse.json(
          { error: 'El formato del email no es válido' },
          { status: 400 }
        );
      }

      // Verificar que el email no esté en uso por otro negocio
      const { data: existingEmail } = await supabase
        .from('businesses')
        .select('id, name')
        .eq('contact_email', normalizedEmail)
        .maybeSingle();

      if (existingEmail) {
        return NextResponse.json(
          { error: `Ya existe un negocio con ese email: ${existingEmail.name}` },
          { status: 400 }
        );
      }
    }

    // Verificar que el slug no exista
    const { data: existingSlug } = await supabase
      .from('businesses')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existingSlug) {
      return NextResponse.json(
        { error: 'Ya existe un negocio con ese slug' },
        { status: 400 }
      );
    }

    const cleanupBusiness = async (businessId: string) => {
      try {
        await supabase.from('businesses').delete().eq('id', businessId);
      } catch (cleanupError) {
        console.error('Error cleaning up business after failure:', cleanupError);
      }
    };

    // Crear el negocio (normalizar email si se proporciona)
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .insert({
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        logo_url,
        contact_email: contact_email ? contact_email.toLowerCase().trim() : null,
        contact_phone: contact_phone?.trim() || null,
        address: address?.trim() || null,
        status: 'active'
      })
      .select()
      .single();

    if (businessError) throw businessError;

    // Crear la suscripción con fecha de próximo pago (30 días después)
    const nextPaymentDate = new Date();
    nextPaymentDate.setDate(nextPaymentDate.getDate() + 30);

    const { error: subscriptionError } = await supabase
      .from('business_subscriptions')
      .insert({
        business_id: business.id,
        plan_id,
        status: 'active',
        next_payment_date: nextPaymentDate.toISOString()
      });

    if (subscriptionError) {
      await cleanupBusiness(business.id);
      throw subscriptionError;
    }

    // Crear usuario administrador inicial
    const { data: adminUser, error: createUserError } = await supabase
      .from('users')
      .insert({
        name: admin_user.name.trim(),
        email: adminEmail,
        password: admin_user.password.trim(),
        role: adminRole,
        business_id: business.id,
        is_active: true,
        permissions: admin_user.permissions ?? []
      })
      .select()
      .single();

    if (createUserError) {
      await cleanupBusiness(business.id);
      throw createUserError;
    }

    return NextResponse.json(
      {
        business,
        admin_user: {
          id: adminUser.id,
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role
        }
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating business:', error);
    return NextResponse.json(
      { error: 'Error al crear negocio', details: error.message },
      { status: 500 }
    );
  }
}
