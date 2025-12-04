// Tipos para el sistema multi-tenant de Oviler

export interface SubscriptionPlan {
  id: string;
  name: 'basic' | 'professional' | 'enterprise';
  display_name: string;
  price_cop: number;
  max_products: number;
  max_users: number;
  features: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  status: 'active' | 'inactive' | 'suspended';
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface BusinessSubscription {
  id: string;
  business_id: string;
  plan_id: string;
  status: 'active' | 'cancelled' | 'suspended' | 'trial';
  started_at: string;
  expires_at?: string;
  next_payment_date?: string;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  plan?: SubscriptionPlan;
  business?: Business;
}

export interface SuperAdmin {
  id: string;
  name: string;
  email: string;
  password: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessWithSubscription extends Business {
  subscription?: BusinessSubscription;
  current_plan?: SubscriptionPlan;
  usage?: {
    total_products: number;
    total_users: number;
  };
}

export interface CreateBusinessInput {
  name: string;
  slug: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  plan_id: string;
}

export interface UpdateBusinessInput {
  name?: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  status?: 'active' | 'inactive' | 'suspended';
}
