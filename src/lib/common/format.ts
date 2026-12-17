import type { GradesBusiness, GradesReview, GradesWebhookDelivery } from './types';

function review({ value }: { value: GradesReview | undefined }): FlatReview {
  const item = value ?? {};
  return {
    review_id: item.uuid ?? null,
    site: item.site ?? null,
    site_name: item.site_name ?? item.source_name ?? null,
    rating: item.rating ?? null,
    recommendation: item.recommendation ?? null,
    title: item.title ?? null,
    text: item.text ?? null,
    text_notice: item.text_notice ?? null,
    author: item.author ?? null,
    published_at: item.published_at ?? null,
    received_at: item.created_at ?? null,
    review_url: item.external_url ?? null,
    reply_text: item.response_text ?? null,
    reply_date: item.response_date ?? null,
    sentiment: item.sentiment ?? null,
    removed_at: item.removed_at ?? null,
  };
}

function business({ value }: { value: GradesBusiness }): FlatBusiness {
  return {
    business_id: value.uuid ?? null,
    name: value.name ?? null,
    location_nickname: value.location_nickname ?? null,
    website: value.website ?? null,
    phone: value.phone ?? null,
    email: value.email ?? null,
    timezone: value.timezone ?? null,
    role: value.role ?? null,
    locations_count: value.locations_count ?? null,
    active: value.active ?? null,
    created_at: value.created_at ?? null,
  };
}

function businessLabel({ value }: { value: GradesBusiness }): string {
  return [value.name, value.location_nickname].filter((part) => typeof part === 'string' && part.trim() !== '').join(' - ');
}

function reviewEvent({ delivery }: { delivery: GradesWebhookDelivery }): FlatReviewEvent {
  const company = delivery.company;
  return {
    event_id: delivery.id ?? null,
    event: delivery.type ?? null,
    event_created_at: delivery.created_at ?? null,
    business_id: typeof company === 'string' ? company : company?.uuid ?? null,
    business_name: typeof company === 'object' && company !== null ? company.name ?? null : null,
    ...review({ value: delivery.data?.review }),
  };
}

export const gradesFormat = { review, business, businessLabel, reviewEvent };

export type FlatReview = {
  review_id: string | null;
  site: string | null;
  site_name: string | null;
  rating: number | null;
  recommendation: string | null;
  title: string | null;
  text: string | null;
  text_notice: string | null;
  author: string | null;
  published_at: string | null;
  received_at: string | null;
  review_url: string | null;
  reply_text: string | null;
  reply_date: string | null;
  sentiment: string | null;
  removed_at: string | null;
};

export type FlatBusiness = {
  business_id: string | null;
  name: string | null;
  location_nickname: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  timezone: string | null;
  role: string | null;
  locations_count: number | null;
  active: boolean | null;
  created_at: string | null;
};

export type FlatReviewEvent = FlatReview & {
  event_id: string | null;
  event: string | null;
  event_created_at: string | null;
  business_id: string | null;
  business_name: string | null;
};
