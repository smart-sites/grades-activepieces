import type { AppConnectionType } from '@activepieces/pieces-framework';

export type GradesAuthValue = {
  type: AppConnectionType.SECRET_TEXT;
  secret_text: string;
};

export type GradesQuery = Record<string, string | string[] | undefined>;

export type GradesBusiness = {
  uuid?: string;
  name?: string;
  location_nickname?: string | null;
  slug?: string | null;
  website?: string | null;
  phone?: string | null;
  email?: string | null;
  timezone?: string | null;
  role?: string | null;
  locations_count?: number | null;
  active?: boolean;
  created_at?: string | null;
};

export type GradesReview = {
  uuid?: string;
  site?: string | null;
  site_name?: string | null;
  source_name?: string | null;
  rating?: number | null;
  recommendation?: string | null;
  title?: string | null;
  text?: string | null;
  text_notice?: string | null;
  author?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  external_url?: string | null;
  response_text?: string | null;
  response_date?: string | null;
  sentiment?: string | null;
  removed_at?: string | null;
};

export type GradesWebhookEndpoint = {
  id?: string;
  secret?: string;
  url?: string;
  active?: boolean;
};

export type GradesWebhookDelivery = {
  id?: string;
  type?: string;
  created_at?: string;
  company?: { uuid?: string; name?: string } | string | null;
  data?: { review?: GradesReview };
};

export type GradesCampaign = {
  id?: string;
  name?: string;
  status?: string;
};

export type GradesList<T> = {
  data?: T[];
  meta?: { next_cursor?: string | null; has_more?: boolean };
};

export type GradesItem<T> = {
  data?: T;
  meta?: { existing?: boolean };
};
