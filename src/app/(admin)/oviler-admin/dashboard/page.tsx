'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SuperAdminDashboard() {
  const router = useRouter();

  useEffect(() => {
    // Redirigir automáticamente a la página de negocios
    router.replace('/oviler-admin/dashboard/businesses');
  }, [router]);

  return null;
}
