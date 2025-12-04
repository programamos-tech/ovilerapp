'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Building2,
  CreditCard,
  BarChart3,
  Package,
  Users,
  Settings,
  FileText,
  DollarSign,
  HelpCircle,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const navigation = [
  {
    name: 'Negocios',
    href: '/oviler-admin/dashboard/businesses',
    icon: Building2,
    description: 'Gestionar negocios'
  },
  {
    name: 'Suscripciones',
    href: '/oviler-admin/dashboard/subscriptions',
    icon: CreditCard,
    description: 'Planes y pagos'
  },
  {
    name: 'Métricas',
    href: '/oviler-admin/dashboard/metrics',
    icon: BarChart3,
    description: 'Estadísticas y análisis'
  },
  {
    name: 'Planes',
    href: '/oviler-admin/dashboard/plans',
    icon: Package,
    description: 'Gestionar planes'
  },
  {
    name: 'Usuarios',
    href: '/oviler-admin/dashboard/users',
    icon: Users,
    description: 'Super administradores'
  },
  {
    name: 'Facturación',
    href: '/oviler-admin/dashboard/billing',
    icon: DollarSign,
    description: 'Pagos y facturas'
  },
  {
    name: 'Reportes',
    href: '/oviler-admin/dashboard/reports',
    icon: FileText,
    description: 'Reportes detallados'
  },
  {
    name: 'Configuración',
    href: '/oviler-admin/dashboard/settings',
    icon: Settings,
    description: 'Ajustes del sistema'
  }
];

interface AdminSidebarProps {
  className?: string;
}

export function AdminSidebar({ className }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target as Node) &&
        isMobileMenuOpen
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    await fetch('/api/oviler-admin/auth/logout', { method: 'POST' });
    router.push('/oviler-admin/login');
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="fixed top-4 left-4 z-50 xl:hidden p-2 rounded-lg bg-white shadow-lg hover:bg-gray-50 transition-colors"
        aria-label="Toggle menu"
      >
        {isMobileMenuOpen ? (
          <X className="w-6 h-6 text-gray-700" />
        ) : (
          <Menu className="w-6 h-6 text-gray-700" />
        )}
      </button>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 xl:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 bg-white shadow-xl transform transition-all duration-300 ease-in-out xl:translate-x-0',
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full xl:translate-x-0',
          className
        )}
        style={{
          fontFamily: 'var(--font-inter)',
          background: '#FAFBFC',
          boxShadow: '1px 0 0 rgba(0, 0, 0, 0.05)'
        }}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between px-6 py-6 border-b border-gray-100">
            <Link 
              href="/oviler-admin/dashboard/businesses" 
              className="group"
            >
              <span
                className="text-4xl font-black tracking-tighter text-gray-900 group-hover:text-[#5CA9F5] transition-all duration-300 block animate-[logo-entrance_0.6s_ease-out] group-hover:animate-[logo-glow_2s_ease-in-out_infinite]"
                style={{ 
                  fontFamily: 'var(--font-inter)',
                  animationFillMode: 'both'
                }}
              >
                Oviler
              </span>
              <p className="text-xs text-gray-400 mt-1 animate-[logo-entrance_0.6s_ease-out_0.1s] opacity-0" style={{ animationFillMode: 'both' }}>
                Super Admin
              </p>
            </Link>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="xl:hidden p-1.5 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              // Lógica mejorada: solo activo si es exactamente la ruta o es una subruta directa
              // Pero excluir si es el dashboard y estamos en otra ruta
              let isActive = false;
              if (item.href === '/oviler-admin/dashboard') {
                // Para dashboard, solo activo si es exactamente esa ruta
                isActive = pathname === item.href;
              } else {
                // Para otras rutas, activo si empieza con la ruta
                isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
              }
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200',
                    isActive
                      ? 'bg-[#5CA9F5]/10 text-[#5CA9F5]'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50/50'
                  )}
                  style={{ fontFamily: 'var(--font-inter)' }}
                >
                  {/* Indicador lateral sutil */}
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#5CA9F5] rounded-r-full" />
                  )}
                  
                  {/* Icono simple */}
                  <item.icon className={cn(
                    'w-5 h-5 transition-colors duration-200 flex-shrink-0',
                    isActive 
                      ? 'text-[#5CA9F5]' 
                      : 'text-gray-500 group-hover:text-gray-700'
                  )} />
                  
                  {/* Contenido del texto */}
                  <div className="flex-1 min-w-0">
                    <div className={cn(
                      'font-medium text-sm transition-colors duration-200',
                      isActive ? 'text-[#5CA9F5]' : 'text-gray-700 group-hover:text-gray-900'
                    )}>
                      {item.name}
                    </div>
                    <div className={cn(
                      'text-xs mt-0.5 transition-colors duration-200',
                      isActive ? 'text-[#5CA9F5]/70' : 'text-gray-400 group-hover:text-gray-500'
                    )}>
                      {item.description}
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="border-t border-gray-100 p-4 space-y-1">
            <Link
              href="/oviler-admin/dashboard/help"
              className="group flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50/50 transition-all duration-200"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              <HelpCircle className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
              <span className="font-medium">Ayuda y Soporte</span>
            </Link>
            <button
              onClick={handleLogout}
              className="w-full group flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-500 hover:text-red-600 hover:bg-red-50/50 transition-all duration-200"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              <LogOut className="w-4 h-4 transition-colors duration-200" />
              <span className="font-medium">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

