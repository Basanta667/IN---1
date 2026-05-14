export interface PteroNode {
  id: number;
  uuid: string;
  public: boolean;
  name: string;
  description: string;
  location_id: number;
  fqdn: string;
  scheme: string;
  behind_proxy: boolean;
  maintenance_mode: boolean;
  memory: number;
  memory_overallocate: number;
  disk: number;
  disk_overallocate: number;
  upload_size: number;
  daemon_listen: number;
  daemon_sftp: number;
  daemon_base: string;
  created_at: string;
  updated_at: string;
  is_online?: boolean;
  last_changed?: number;
  ping?: number;
  uptime_percentage?: string;
  server_count?: number;
  memory_allocated?: number;
  disk_allocated?: number;
  allocations?: {
    total: number;
    free: number;
  };
}

export interface PteroService {
  name: string;
  url: string;
  is_online: boolean;
  last_changed?: number;
  ping?: number;
  uptime_percentage?: string;
}

export interface PteroNodeResponse {
  object: "list";
  data: {
    object: "node";
    attributes: PteroNode;
  }[];
  services?: PteroService[];
  total_users?: number;
  total_servers?: number;
  discord_stats?: {
    total: number;
    online: number;
    offline: number;
  } | null;
  server_stats?: {
    total: number;
    online: number;
    offline: number;
  };
  meta: {
    pagination: {
      total: number;
      count: number;
      per_page: number;
      current_page: number;
      total_pages: number;
    };
  };
}

export interface ConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasKey: boolean;
}
