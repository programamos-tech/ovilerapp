'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BusinessWithSubscription } from '@/types/multitenant';
import { Plus, Building2, Users, Package, TrendingUp, ShoppingCart, CreditCard, Activity } from 'lucide-react';

export default function BusinessesPage() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<BusinessWithSubscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    try {
      const response = await fetch('/api/oviler-admin/businesses');
      const data = await response.json();
      setBusinesses(data);
    } catch (error) {
      console.error('Error loading businesses:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      active: { label: 'Activo', className: 'bg-green-100 text-green-800' },
      inactive: { label: 'Inactivo', className: 'bg-gray-100 text-gray-800' },
      suspended: { label: 'Suspendido', className: 'bg-red-100 text-red-800' }
    };
    const variant = variants[status] || variants.active;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5CA9F5] mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen"
      style={{
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 50%, #E1EEFF 100%)',
        fontFamily: 'var(--font-inter)'
      }}
    >
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 
                className="text-2xl font-bold text-gray-900"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                Negocios
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">Gestiona todos los negocios registrados</p>
            </div>
            <Button
              onClick={() => router.push('/oviler-admin/dashboard/new-business')}
              className="rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ 
                backgroundColor: '#5CA9F5',
                fontFamily: 'var(--font-inter)'
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Negocio
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Negocios</p>
                  <p className="text-2xl font-bold text-gray-900">{businesses.length}</p>
                </div>
                <Building2 className="w-8 h-8 text-[#5CA9F5] opacity-60" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Activos</p>
                  <p className="text-2xl font-bold text-green-600">
                    {businesses.filter(b => b.status === 'active').length}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-green-500 opacity-60" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Usuarios</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {businesses.reduce((acc, b) => acc + (b.usage?.total_users || 0), 0)}
                  </p>
                </div>
                <Users className="w-8 h-8 text-blue-500 opacity-60" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Productos</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {businesses.reduce((acc, b) => acc + (b.usage?.total_products || 0), 0)}
                  </p>
                </div>
                <Package className="w-8 h-8 text-purple-500 opacity-60" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Ventas</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {businesses.reduce((acc, b) => acc + (b.usage?.total_sales || 0), 0)}
                  </p>
                </div>
                <ShoppingCart className="w-8 h-8 text-orange-500 opacity-60" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Suscripciones</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {businesses.filter(b => b.subscription && b.subscription.length > 0).length}
                  </p>
                </div>
                <CreditCard className="w-8 h-8 text-indigo-500 opacity-60" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Businesses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500 text-lg font-medium">No hay negocios registrados</p>
              <p className="text-sm text-gray-400 mt-2">Crea el primer negocio para comenzar</p>
            </div>
          ) : (
            businesses.map((business) => (
              <Card
                key={business.id}
                className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-0 shadow-sm"
                onClick={() => router.push(`/oviler-admin/dashboard/businesses/${business.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    {/* Logo del negocio */}
                    {business.logo_url ? (
                      <img
                        src={business.logo_url}
                        alt={business.name}
                        className="w-12 h-12 rounded-xl object-cover border border-gray-200 flex-shrink-0"
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.style.display = 'none';
                          const fallback = img.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${business.logo_url ? 'hidden' : ''}`}
                      style={{
                        background: 'linear-gradient(135deg, #5CA9F5 0%, #3C7DC2 100%)'
                      }}
                    >
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <CardTitle className="text-lg truncate">{business.name}</CardTitle>
                        {getStatusBadge(business.status)}
                      </div>
                      <CardDescription className="truncate">{business.slug}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{business.usage?.total_users || 0} usuarios</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{business.usage?.total_products || 0} productos</span>
                    </div>
                    {business.contact_email && (
                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
                        <span className="truncate">{business.contact_email}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

