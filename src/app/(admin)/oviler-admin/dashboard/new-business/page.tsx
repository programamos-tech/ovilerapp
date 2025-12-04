'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Building2, Check, Eye, EyeOff, RefreshCw, Copy } from 'lucide-react';
import { SubscriptionPlan } from '@/types/multitenant';

export default function NewBusinessPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    logo_url: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    plan_id: ''
  });
  const [adminUser, setAdminUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'admin'
  });
  const [autoAdminName, setAutoAdminName] = useState('');
  const [autoAdminEmail, setAutoAdminEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordCopied, setPasswordCopied] = useState(false);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await fetch('/api/oviler-admin/plans');
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error('Error loading plans:', error);
    }
  };

  const generatePassword = (length = 10) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789!@#$%';
    let result = '';
    for (let i = 0; i < length; i++) {
      const index = Math.floor(Math.random() * chars.length);
      result += chars.charAt(index);
    }
    return result;
  };

  useEffect(() => {
    if (!adminUser.password) {
      setAdminUser(prev => ({ ...prev, password: generatePassword() }));
    }
  }, []);

  useEffect(() => {
    if (!formData.name) return;
    const suggestedName = `${formData.name} Admin`;
    if (!adminUser.name || adminUser.name === autoAdminName) {
      setAutoAdminName(suggestedName);
      setAdminUser(prev => ({ ...prev, name: suggestedName }));
    }
  }, [formData.name]);

  useEffect(() => {
    if (!formData.slug) return;
    const suggestedEmail = `admin@${formData.slug.replace(/[^a-z0-9-]/g, '')}.com`;
    if (!adminUser.email || adminUser.email === autoAdminEmail) {
      setAutoAdminEmail(suggestedEmail);
      setAdminUser(prev => ({ ...prev, email: suggestedEmail }));
    }
  }, [formData.slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/oviler-admin/businesses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          admin_user: adminUser
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error al crear negocio');
      }

      router.push('/oviler-admin/dashboard');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePassword = () => {
    const newPassword = generatePassword();
    setAdminUser(prev => ({ ...prev, password: newPassword }));
    setPasswordCopied(false);
  };

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(adminUser.password);
      setPasswordCopied(true);
      setTimeout(() => setPasswordCopied(false), 2000);
    } catch (error) {
      console.error('Error copying password:', error);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    if (field === 'name') {
      const slug = value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setFormData(prev => ({ ...prev, slug }));
    }
  };

  const handleAdminChange = (field: string, value: string) => {
    setAdminUser(prev => ({ ...prev, [field]: value }));
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(price);
  };

  return (
    <div className="min-h-screen" style={{
      backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 50%, #E1EEFF 100%)',
      fontFamily: 'var(--font-inter)'
    }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          className="mb-4"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver
        </Button>

        <Card className="shadow-xl">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-[#5CA9F5] to-[#3C7DC2] rounded-lg flex items-center justify-center shadow-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle style={{ fontFamily: 'var(--font-inter)' }}>
                  Crear Nuevo Negocio
                </CardTitle>
                <CardDescription>
                  Configura un nuevo negocio en la plataforma Oviler
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Información Básica */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg" style={{ fontFamily: 'var(--font-inter)' }}>
                  Información Básica
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Negocio *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="Mi Tienda"
                      required
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="slug">Slug (URL) *</Label>
                    <Input
                      id="slug"
                      value={formData.slug}
                      onChange={(e) => handleChange('slug', e.target.value)}
                      placeholder="mi-tienda"
                      required
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                    <p className="text-xs text-gray-500">
                      Se genera automáticamente desde el nombre
                    </p>
                  </div>
                </div>
              </div>

              {/* Información de Contacto */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg" style={{ fontFamily: 'var(--font-inter)' }}>
                  Información de Contacto
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contact_email">Email</Label>
                    <Input
                      id="contact_email"
                      type="email"
                      value={formData.contact_email}
                      onChange={(e) => handleChange('contact_email', e.target.value)}
                      placeholder="contacto@mitienda.com"
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact_phone">Teléfono</Label>
                    <Input
                      id="contact_phone"
                      value={formData.contact_phone}
                      onChange={(e) => handleChange('contact_phone', e.target.value)}
                      placeholder="+57 300 123 4567"
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Dirección</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    placeholder="Calle 123 #45-67, Bogotá"
                    className="rounded-xl"
                    style={{ fontFamily: 'var(--font-inter)' }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="logo_url">URL del Logo</Label>
                  <Input
                    id="logo_url"
                    type="url"
                    value={formData.logo_url}
                    onChange={(e) => handleChange('logo_url', e.target.value)}
                    placeholder="https://ejemplo.com/logo.png"
                    className="rounded-xl"
                    style={{ fontFamily: 'var(--font-inter)' }}
                  />
                </div>
              </div>

              {/* Plan de Suscripción */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg" style={{ fontFamily: 'var(--font-inter)' }}>
                  Plan de Suscripción *
                </h3>
                <Select
                  value={formData.plan_id}
                  onValueChange={(value) => handleChange('plan_id', value)}
                  required
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Seleccionar plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{plan.display_name}</span>
                          <span className="ml-4 text-sm text-gray-500">
                            {formatPrice(plan.price_cop)}/mes
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Mostrar detalles del plan seleccionado */}
                {formData.plan_id && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    {plans
                      .filter(p => p.id === formData.plan_id)
                      .map(plan => (
                        <Card key={plan.id} className="bg-gradient-to-br from-blue-50 to-indigo-50">
                          <CardHeader>
                            <CardTitle className="text-lg">{plan.display_name}</CardTitle>
                            <p className="text-2xl font-bold text-blue-600">
                              {formatPrice(plan.price_cop)}
                              <span className="text-sm text-gray-600">/mes</span>
                            </p>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-2">
                              <div className="flex items-center text-sm">
                                <Check className="w-4 h-4 mr-2 text-green-600" />
                                Hasta {plan.max_products.toLocaleString()} productos
                              </div>
                              <div className="flex items-center text-sm">
                                <Check className="w-4 h-4 mr-2 text-green-600" />
                                Hasta {plan.max_users} usuarios
                              </div>
                              {plan.features.map((feature, idx) => (
                                <div key={idx} className="flex items-center text-sm">
                                  <Check className="w-4 h-4 mr-2 text-green-600" />
                                  {feature}
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                )}
              </div>

              {/* Usuario Administrador */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg" style={{ fontFamily: 'var(--font-inter)' }}>
                  Usuario Administrador *
                </h3>
                <p className="text-sm text-gray-500">
                  Estas serán las credenciales iniciales que el negocio usará para ingresar a Oviler.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="admin-name">Nombre completo *</Label>
                    <Input
                      id="admin-name"
                      value={adminUser.name}
                      onChange={(e) => handleAdminChange('name', e.target.value)}
                      placeholder="Nombre del administrador"
                      required
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-email">Email *</Label>
                    <Input
                      id="admin-email"
                      type="email"
                      value={adminUser.email}
                      onChange={(e) => handleAdminChange('email', e.target.value)}
                      placeholder="admin@negocio.com"
                      required
                      className="rounded-xl"
                      style={{ fontFamily: 'var(--font-inter)' }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="admin-password">Contraseña *</Label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="text-xs text-blue-600 hover:text-blue-500 flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Generar
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyPassword}
                          className="text-xs text-blue-600 hover:text-blue-500 flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {passwordCopied ? 'Copiada' : 'Copiar'}
                        </button>
                      </div>
                    </div>
                    <div className="relative">
                      <Input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        value={adminUser.password}
                        onChange={(e) => handleAdminChange('password', e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        className="rounded-xl pr-12"
                        style={{ fontFamily: 'var(--font-inter)' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">Mínimo 6 caracteres</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-role">Rol *</Label>
                    <Select
                      value={adminUser.role}
                      onValueChange={(value) => handleAdminChange('role', value)}
                    >
                      <SelectTrigger id="admin-role" className="rounded-xl">
                        <SelectValue placeholder="Selecciona un rol" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="vendedor">Vendedor</SelectItem>
                        <SelectItem value="inventario">Inventario</SelectItem>
                        <SelectItem value="contador">Contador</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      Este usuario será el primer acceso del negocio. Podrá crear más usuarios desde la aplicación.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                  className="rounded-full"
                  style={{ fontFamily: 'var(--font-inter)' }}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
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
                  {loading ? 'Creando...' : 'Crear Negocio'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
