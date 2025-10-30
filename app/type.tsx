export interface LocalCategory {
  id: number;
  name: string;
  remote_id: string | null;
  updated_at: string;
}

export interface LocalProduct {
  id: number;
  name: string;
  price: number;
  unit: string;
  description: string;
  image_uri: string;
  category_id: number;
  remote_id: string | null;
  updated_at: string;
  is_deleted: number;
}

export interface RemoteCategory {
  id: string; // từ MockAPI là string
  name: string;
  updateAt: string;
}

export interface RemoteProduct {
  id: string;
  name: string;
  price: string;
  unit: string;
  description: string;
  image_uri: string;
  category_id: string;
  updateAt: string;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  deleted: number;
  failed: number;
}
