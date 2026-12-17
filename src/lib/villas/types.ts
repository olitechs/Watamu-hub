export interface VillaRow {
  id: string;
  name: string;
  slug: string;
  export_token: string;
  created_at: string;
}

export interface SourceRow {
  id: string;
  villa_id: string;
  source: string;
  label: string | null;
  url: string;
  last_synced_at: string | null;
  last_attempted_at: string | null;
  last_error: string | null;
  created_at: string;
}

export interface BookingRow {
  id: string;
  villa_id: string;
  source: string;
  start_date: string;
  end_date: string;
  summary: string | null;
  external_uid: string | null;
  manual: boolean;
  created_at: string;
}
