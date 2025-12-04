// Layout especial para el super-admin (sin el layout principal de la app)
// Este layout NO debe tener <html> y <body> porque Next.js ya los tiene en el layout raíz

import type { Metadata } from 'next';
import '../../globals.css';
import { AdminSidebar } from '@/components/oviler-admin/admin-sidebar';

export const metadata: Metadata = {
  title: 'Oviler Super Admin',
  description: 'Panel de administración multi-tenant de Oviler',
};

export default function OvilerAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Layout con sidebar para el super admin
  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 xl:ml-64 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
