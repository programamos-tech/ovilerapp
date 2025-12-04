// API para operaciones individuales de negocios

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/oviler-admin/businesses/[id] - Obtener negocio específico
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data: business, error } = await supabase
      .from('businesses')
      .select(`
        *,
        subscription:business_subscriptions(
          *,
          plan:subscription_plans(*)
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!business) {
      return NextResponse.json(
        { error: 'Negocio no encontrado' },
        { status: 404 }
      );
    }

    // Obtener estadísticas
    const [
      { count: products },
      { count: users },
      { count: sales },
      { count: clients }
    ] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('business_id', id),
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('business_id', id),
      supabase.from('sales').select('*', { count: 'exact', head: true }).eq('business_id', id),
      supabase.from('clients').select('*', { count: 'exact', head: true }).eq('business_id', id)
    ]);

    return NextResponse.json({
      ...business,
      usage: {
        total_products: products || 0,
        total_users: users || 0,
        total_sales: sales || 0,
        total_clients: clients || 0
      }
    });
  } catch (error: any) {
    console.error('Error fetching business:', error);
    return NextResponse.json(
      { error: 'Error al obtener negocio', details: error.message },
      { status: 500 }
    );
  }
}

// PATCH /api/oviler-admin/businesses/[id] - Actualizar negocio
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const body = await request.json();

    const { name, logo_url, contact_email, contact_phone, address, status } = body;

    // Validar email si se está actualizando
    if (contact_email !== undefined && contact_email !== null) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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
        .neq('id', id) // Excluir el negocio actual
        .maybeSingle();

      if (existingEmail) {
        return NextResponse.json(
          { error: `Ya existe otro negocio con ese email: ${existingEmail.name}` },
          { status: 400 }
        );
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    if (name) updateData.name = name.trim();
    if (logo_url !== undefined) updateData.logo_url = logo_url;
    if (contact_email !== undefined) {
      updateData.contact_email = contact_email ? contact_email.toLowerCase().trim() : null;
    }
    if (contact_phone !== undefined) {
      updateData.contact_phone = contact_phone ? contact_phone.trim() : null;
    }
    if (address !== undefined) {
      updateData.address = address ? address.trim() : null;
    }
    if (status) updateData.status = status;

    const { data: business, error } = await supabase
      .from('businesses')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(business);
  } catch (error: any) {
    console.error('Error updating business:', error);
    return NextResponse.json(
      { error: 'Error al actualizar negocio', details: error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/oviler-admin/businesses/[id] - Eliminar negocio
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { error } = await supabase
      .from('businesses')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting business:', error);
    return NextResponse.json(
      { error: 'Error al eliminar negocio', details: error.message },
      { status: 500 }
    );
  }
}
