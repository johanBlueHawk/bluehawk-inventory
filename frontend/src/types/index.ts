export type UserRole = 'admin' | 'tecnico' | 'encargado' | 'consulta';

export type AssetStatus = 
  | 'Nuevo'
  | 'Activo'
  | 'En almacén'
  | 'Asignado'
  | 'En reparación'
  | 'Dañado'
  | 'Perdido'
  | 'Retirado'
  | 'Desechado';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface UserCreateInput {
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  password: string;
  is_active?: boolean;
}

export interface UserUpdateInput {
  full_name?: string;
  email?: string;
  role?: UserRole;
  is_active?: boolean;
  password?: string;
}

export interface Category {
  id: number;
  name: string;
  icon: string;
  description?: string;
}

export interface CategoryCreateInput {
  name: string;
  icon?: string;
  description?: string;
}

export interface CategoryUpdateInput {
  name?: string;
  icon?: string;
  description?: string;
}

export interface Location {
  id: number;
  building: string;
  floor: string;
  room_or_office: string;
  rack_or_shelf?: string;
  box_or_area?: string;
  full_path: string;
}

export interface LocationCreateInput {
  building?: string;
  floor: string;
  room_or_office: string;
  rack_or_shelf?: string;
  box_or_area?: string;
}

export interface LocationUpdateInput {
  building?: string;
  floor?: string;
  room_or_office?: string;
  rack_or_shelf?: string;
  box_or_area?: string;
}

export interface AssetPhoto {
  id: number;
  file_path: string;
  is_primary: boolean;
  caption?: string;
  uploaded_at: string;
}

export interface AuditLog {
  id: number;
  asset_id?: number;
  user_id?: number;
  user_name: string;
  action: string;
  field_name?: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
}

export interface Asset {
  id: number;
  internal_code: string;
  name: string;
  description?: string;
  category_id: number;
  brand?: string;
  model?: string;
  serial_number?: string;
  mac_address?: string;
  location_id: number;
  status: AssetStatus;
  assigned_to?: string;
  loan_start_date?: string;
  loan_due_date?: string;
  purchase_date?: string;
  warranty_expiry?: string;
  supplier?: string;
  notes?: string;
  created_by_id?: number;
  created_at: string;
  updated_at: string;
  category?: Category;
  location?: Location;
  photos?: AssetPhoto[];
  audit_logs?: AuditLog[];
}

export interface DashboardStats {
  counters: {
    total: number;
    activo: number;
    en_almacen: number;
    asignado: number;
    danado: number;
    en_reparacion: number;
    nuevo: number;
    retirado: number;
  };
  by_category: { category: string; count: number }[];
  recent_assets: {
    id: number;
    internal_code: string;
    name: string;
    brand?: string;
    model?: string;
    status: AssetStatus;
    category?: string;
    location?: string;
    created_at: string;
  }[];
  recent_activities: {
    id: number;
    asset_id?: number;
    user_name: string;
    action: string;
    field_name?: string;
    old_value?: string;
    new_value?: string;
    created_at: string;
  }[];
}

export interface LabelParseResponse {
  recognition_source: 'heuristic' | 'openai_vision';
  recognition_warning?: string;
  auto_register_eligible: boolean;
  brand?: string;
  model?: string;
  serial_number?: string;
  mac_address?: string;
  suggested_category_id?: number;
  suggested_category_name?: string;
  suggested_name?: string;
  duplicate_warning?: string;
  duplicate_asset_code?: string;
  confidence: number;
  raw_extracted_info: Record<string, any>;
}
