// API de logout para super-admin

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete('oviler_super_admin');

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error en logout super-admin:', error);
    return NextResponse.json(
      { error: 'Error al cerrar sesión', details: error.message },
      { status: 500 }
    );
  }
}
