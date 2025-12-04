'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Users, Package, ShoppingCart, UserPlus, Edit, Trash2, Mail, Phone, MapPin, Calendar, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { PaymentReminderModal } from '@/components/oviler-admin/payment-reminder-modal';

interface BusinessDetail {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  status: string;
  created_at: string;
  subscription?: Array<{
    id: string;
    next_payment_date?: string;
    plan: {
      name: string;
      display_name: string;
      price_cop: number;
      max_users: number;
      max_products: number;
    };
  }>;
  usage: {
    total_products: number;
    total_users: number;
    total_sales: number;
    total_clients: number;
  };
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login?: string;
}

export default function BusinessDetailPage() {
  const router = useRouter();
  const params = useParams();
  const businessId = params.id as string;
  
  const [business, setBusiness] = useState<BusinessDetail | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'admin'
  });
  const [userFormError, setUserFormError] = useState('');
  const [showPaymentReminder, setShowPaymentReminder] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [updatingBusiness, setUpdatingBusiness] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    logo_url: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    status: 'active' as 'active' | 'inactive' | 'suspended'
  });
  const [editFormError, setEditFormError] = useState('');

  useEffect(() => {
    if (businessId) {
      loadBusiness();
      loadUsers();
    }
  }, [businessId]);

  // Verificar si debe mostrarse el recordatorio de pago
  useEffect(() => {
    if (business && business.subscription && business.subscription.length > 0) {
      const subscription = business.subscription[0];
      if (subscription.next_payment_date) {
        const paymentDate = new Date(subscription.next_payment_date);
        const today = new Date();
        const daysUntilPayment = Math.ceil((paymentDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        // Mostrar el modal si faltan 7 días o menos para el pago, o si ya está vencido
        if (daysUntilPayment <= 7) {
          // Verificar si el usuario ya cerró el modal en esta sesión
          const reminderDismissed = sessionStorage.getItem(`payment_reminder_${businessId}`);
          if (!reminderDismissed) {
            setShowPaymentReminder(true);
          }
        }
      }
    }
  }, [business, businessId]);

  const loadBusiness = async () => {
    try {
      const response = await fetch(`/api/oviler-admin/businesses/${businessId}`);
      if (!response.ok) {
        throw new Error('Negocio no encontrado');
      }
      const data = await response.json();
      setBusiness(data);
      // Inicializar formulario de edición con los datos del negocio
      setEditFormData({
        name: data.name || '',
        logo_url: data.logo_url || '',
        contact_email: data.contact_email || '',
        contact_phone: data.contact_phone || '',
        address: data.address || '',
        status: data.status || 'active'
      });
    } catch (error) {
      console.error('Error loading business:', error);
      router.push('/oviler-admin/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const response = await fetch(`/api/oviler-admin/businesses/${businessId}/users`);
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');
    setCreatingUser(true);

    try {
      const response = await fetch(`/api/oviler-admin/businesses/${businessId}/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userFormData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al crear usuario');
      }

      // Limpiar formulario y cerrar modal
      setUserFormData({ name: '', email: '', password: '', role: 'admin' });
      setIsCreateUserModalOpen(false);
      
      // Recargar usuarios y negocio
      await loadUsers();
      await loadBusiness();
      
      alert('Usuario creado exitosamente');
    } catch (error: any) {
      setUserFormError(error.message);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdatePayment = async () => {
    // Aquí puedes implementar la lógica para actualizar la fecha de pago
    // Por ejemplo, marcar como pagado y establecer la próxima fecha
    try {
      const subscription = business?.subscription?.[0];
      if (!subscription) return;

      const response = await fetch(`/api/oviler-admin/businesses/${businessId}/subscription`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mark_as_paid: true
        })
      });

      if (response.ok) {
        await loadBusiness();
        sessionStorage.setItem(`payment_reminder_${businessId}`, 'true');
      }
    } catch (error) {
      console.error('Error updating payment:', error);
    }
  };

  const handleClosePaymentReminder = () => {
    setShowPaymentReminder(false);
    // Guardar en sessionStorage para no mostrar el modal de nuevo en esta sesión
    sessionStorage.setItem(`payment_reminder_${businessId}`, 'true');
  };

  const handleEditBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditFormError('');
    setUpdatingBusiness(true);

    try {
      const response = await fetch(`/api/oviler-admin/businesses/${businessId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editFormData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al actualizar negocio');
      }

      // Recargar datos del negocio
      await loadBusiness();
      setIsEditModalOpen(false);
      
      alert('Negocio actualizado exitosamente');
    } catch (error: any) {
      setEditFormError(error.message);
    } finally {
      setUpdatingBusiness(false);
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

  const getPlanBadge = (planName: string) => {
    const variants: Record<string, any> = {
      basic: { label: 'Básico', className: 'bg-blue-100 text-blue-800' },
      professional: { label: 'Profesional', className: 'bg-purple-100 text-purple-800' },
      enterprise: { label: 'Empresarial', className: 'bg-orange-100 text-orange-800' }
    };
    const variant = variants[planName] || variants.basic;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  if (loading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{
          backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 50%, #E1EEFF 100%)',
          fontFamily: 'var(--font-inter)'
        }}
      >
        <div className="text-center">
          <div 
            className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto"
            style={{ borderTopColor: '#5CA9F5', borderRightColor: '#5CA9F5' }}
          ></div>
          <p className="mt-4 text-gray-600" style={{ fontFamily: 'var(--font-inter)' }}>Cargando...</p>
        </div>
      </div>
    );
  }

  if (!business) {
    return null;
  }

  const plan = business.subscription?.[0]?.plan;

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
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {business.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={business.name}
                  className="w-12 h-12 rounded-xl object-cover shadow-lg shrink-0 border border-gray-200"
                  onError={(e) => {
                    // Si el logo falla, ocultar y mostrar el icono por defecto
                    const img = e.currentTarget;
                    img.style.display = 'none';
                    const fallback = document.createElement('div');
                    fallback.className = 'w-12 h-12 bg-gradient-to-br from-[#5CA9F5] to-[#3C7DC2] rounded-xl flex items-center justify-center shadow-lg shrink-0';
                    fallback.innerHTML = '<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>';
                    img.parentElement?.appendChild(fallback);
                  }}
                />
              ) : (
                <div className="w-12 h-12 bg-gradient-to-br from-[#5CA9F5] to-[#3C7DC2] rounded-xl flex items-center justify-center shadow-lg shrink-0">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 
                  className="text-xl sm:text-2xl font-bold text-gray-900 truncate" 
                  style={{ fontFamily: 'var(--font-inter)' }}
                  title={business.name}
                >
                  {business.name}
                </h1>
                <p className="text-sm text-gray-500">Detalle del negocio</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              {getStatusBadge(business.status)}
              {plan && getPlanBadge(plan.name)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Business Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Usuarios</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {business.usage.total_users} / {plan?.max_users || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Productos</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {business.usage.total_products} / {plan?.max_products || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Ventas</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{business.usage.total_sales}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clientes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{business.usage.total_clients}</div>
                </CardContent>
              </Card>
            </div>

            {/* Business Details */}
            <Card>
              <CardHeader>
                <CardTitle>Información del Negocio</CardTitle>
                <CardDescription>Detalles y configuración</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-500">Slug</label>
                    <p className="text-base font-medium">{business.slug}</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-500">Estado</label>
                    <div className="mt-1">
                      {getStatusBadge(business.status)}
                    </div>
                  </div>
                  {business.contact_email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <div>
                        <label className="text-sm font-semibold text-gray-500">Email</label>
                        <p className="text-base font-medium">{business.contact_email}</p>
                      </div>
                    </div>
                  )}
                  {business.contact_phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <div>
                        <label className="text-sm font-semibold text-gray-500">Teléfono</label>
                        <p className="text-base font-medium">{business.contact_phone}</p>
                      </div>
                    </div>
                  )}
                  {business.address && (
                    <div className="flex items-start gap-2 md:col-span-2">
                      <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                      <div>
                        <label className="text-sm font-semibold text-gray-500">Dirección</label>
                        <p className="text-base font-medium">{business.address}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <div>
                      <label className="text-sm font-semibold text-gray-500">Fecha de Creación</label>
                      <p className="text-base font-medium">
                        {new Date(business.created_at).toLocaleDateString('es-CO')}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Users List */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Usuarios del Negocio</CardTitle>
                    <CardDescription>Gestiona los usuarios de este negocio</CardDescription>
                  </div>
                  <Button
                    onClick={() => setIsCreateUserModalOpen(true)}
                    className="rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
                    style={{ 
                      backgroundColor: '#5CA9F5',
                      fontFamily: 'var(--font-inter)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#3C7DC2';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#5CA9F5';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Nuevo Usuario
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {usersLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#5CA9F5] mx-auto"></div>
                  </div>
                ) : users.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>No hay usuarios registrados</p>
                    <p className="text-sm mt-2">Crea el primer usuario para este negocio</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {users.map((user) => (
                      <div
                        key={user.id}
                        className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <h3 className="font-semibold">{user.name}</h3>
                              <Badge className={user.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                                {user.is_active ? 'Activo' : 'Inactivo'}
                              </Badge>
                              <Badge variant="outline">{user.role}</Badge>
                            </div>
                            <p className="text-sm text-gray-500">{user.email}</p>
                            {user.last_login && (
                              <p className="text-xs text-gray-400 mt-1">
                                Último acceso: {new Date(user.last_login).toLocaleDateString('es-CO')}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Plan de Suscripción</CardTitle>
              </CardHeader>
              <CardContent>
                {plan ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold text-gray-500">Plan</label>
                      <div className="mt-1">
                        {getPlanBadge(plan.name)}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-500">Límites</label>
                      <div className="mt-2 space-y-2 text-sm">
                        <p>Usuarios: {plan.max_users}</p>
                        <p>Productos: {plan.max_products}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No hay plan asignado</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Acciones</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start rounded-full"
                  onClick={() => setIsEditModalOpen(true)}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Editar Negocio
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start rounded-full text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => {
                    if (confirm('¿Estás seguro de eliminar este negocio?')) {
                      // TODO: Implementar eliminación
                      alert('Funcionalidad de eliminación próximamente');
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar Negocio
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modal de Crear Usuario */}
      <Dialog open={isCreateUserModalOpen} onOpenChange={setIsCreateUserModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'var(--font-inter)' }}>
              Crear Nuevo Usuario
            </DialogTitle>
            <DialogDescription>
              Crea un usuario para que pueda acceder al negocio <strong>{business.name}</strong>
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Nombre completo *</Label>
              <Input
                id="user-name"
                type="text"
                placeholder="Juan Pérez"
                value={userFormData.name}
                onChange={(e) => setUserFormData(prev => ({ ...prev, name: e.target.value }))}
                required
                disabled={creatingUser}
                className="rounded-xl"
                style={{ fontFamily: 'var(--font-inter)' }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-email">Email *</Label>
              <Input
                id="user-email"
                type="email"
                placeholder="usuario@ejemplo.com"
                value={userFormData.email}
                onChange={(e) => setUserFormData(prev => ({ ...prev, email: e.target.value }))}
                required
                disabled={creatingUser}
                className="rounded-xl"
                style={{ fontFamily: 'var(--font-inter)' }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-password">Contraseña *</Label>
              <div className="relative">
                <Input
                  id="user-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={userFormData.password}
                  onChange={(e) => setUserFormData(prev => ({ ...prev, password: e.target.value }))}
                  required
                  disabled={creatingUser}
                  className="rounded-xl pr-10"
                  style={{ fontFamily: 'var(--font-inter)' }}
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-gray-500">Mínimo 6 caracteres</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-role">Rol *</Label>
              <Select
                value={userFormData.role}
                onValueChange={(value) => setUserFormData(prev => ({ ...prev, role: value }))}
                disabled={creatingUser}
              >
                <SelectTrigger className="rounded-xl" id="user-role">
                  <SelectValue placeholder="Selecciona un rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="vendedor">Vendedor</SelectItem>
                  <SelectItem value="inventario">Inventario</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                {userFormData.role === 'admin' && 'Acceso completo al negocio'}
                {userFormData.role === 'vendedor' && 'Acceso a ventas y clientes'}
                {userFormData.role === 'inventario' && 'Acceso solo a productos'}
              </p>
            </div>

            {userFormError && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {userFormError}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateUserModalOpen(false);
                  setUserFormError('');
                  setUserFormData({ name: '', email: '', password: '', role: 'admin' });
                }}
                disabled={creatingUser}
                className="flex-1 rounded-full"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={creatingUser}
                className="flex-1 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
                style={{ 
                  backgroundColor: '#5CA9F5',
                  fontFamily: 'var(--font-inter)'
                }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = '#3C7DC2';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = '#5CA9F5';
                  }
                }}
              >
                {creatingUser ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creando...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Crear Usuario
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Edición de Negocio */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl" style={{ fontFamily: 'var(--font-inter)' }}>
              Editar Negocio
            </DialogTitle>
            <DialogDescription>
              Actualiza la información del negocio <strong>{business?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleEditBusiness} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-name">Nombre del Negocio *</Label>
                <Input
                  id="edit-name"
                  type="text"
                  placeholder="Mi Negocio"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  disabled={updatingBusiness}
                  className="rounded-xl"
                  style={{ fontFamily: 'var(--font-inter)' }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-email">Email de Contacto</Label>
                <Input
                  id="edit-email"
                  type="email"
                  placeholder="contacto@negocio.com"
                  value={editFormData.contact_email}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                  disabled={updatingBusiness}
                  className="rounded-xl"
                  style={{ fontFamily: 'var(--font-inter)' }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-phone">Teléfono</Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  placeholder="+57 300 123 4567"
                  value={editFormData.contact_phone}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                  disabled={updatingBusiness}
                  className="rounded-xl"
                  style={{ fontFamily: 'var(--font-inter)' }}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-address">Dirección</Label>
                <Input
                  id="edit-address"
                  type="text"
                  placeholder="Calle 123 #45-67, Ciudad"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, address: e.target.value }))}
                  disabled={updatingBusiness}
                  className="rounded-xl"
                  style={{ fontFamily: 'var(--font-inter)' }}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-logo">URL del Logo</Label>
                <Input
                  id="edit-logo"
                  type="url"
                  placeholder="https://ejemplo.com/logo.png"
                  value={editFormData.logo_url}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, logo_url: e.target.value }))}
                  disabled={updatingBusiness}
                  className="rounded-xl"
                  style={{ fontFamily: 'var(--font-inter)' }}
                />
                {editFormData.logo_url && (
                  <div className="mt-2">
                    <img
                      src={editFormData.logo_url}
                      alt="Preview"
                      className="w-16 h-16 rounded-lg object-cover border border-gray-200"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-status">Estado</Label>
                <Select
                  value={editFormData.status}
                  onValueChange={(value: 'active' | 'inactive' | 'suspended') => 
                    setEditFormData(prev => ({ ...prev, status: value }))
                  }
                  disabled={updatingBusiness}
                >
                  <SelectTrigger className="rounded-xl" id="edit-status">
                    <SelectValue placeholder="Selecciona un estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Activo</SelectItem>
                    <SelectItem value="inactive">Inactivo</SelectItem>
                    <SelectItem value="suspended">Suspendido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {editFormError && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {editFormError}
              </div>
            )}

            <div className="flex gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditFormError('');
                  // Restaurar valores originales
                  if (business) {
                    setEditFormData({
                      name: business.name || '',
                      logo_url: business.logo_url || '',
                      contact_email: business.contact_email || '',
                      contact_phone: business.contact_phone || '',
                      address: business.address || '',
                      status: business.status as 'active' | 'inactive' | 'suspended'
                    });
                  }
                }}
                disabled={updatingBusiness}
                className="flex-1 rounded-full"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={updatingBusiness}
                className="flex-1 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
                style={{ 
                  backgroundColor: '#5CA9F5',
                  fontFamily: 'var(--font-inter)'
                }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = '#3C7DC2';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = '#5CA9F5';
                  }
                }}
              >
                {updatingBusiness ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Edit className="w-4 h-4 mr-2" />
                    Guardar Cambios
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Recordatorio de Pago */}
      {business && business.subscription && business.subscription.length > 0 && business.subscription[0].next_payment_date && (
        <PaymentReminderModal
          businessName={business.name}
          nextPaymentDate={business.subscription[0].next_payment_date}
          planName={business.subscription[0].plan?.display_name || business.subscription[0].plan?.name || 'Plan'}
          planPrice={business.subscription[0].plan?.price_cop || 0}
          isOpen={showPaymentReminder}
          onClose={handleClosePaymentReminder}
          onUpdatePayment={handleUpdatePayment}
        />
      )}
    </div>
  );
}

