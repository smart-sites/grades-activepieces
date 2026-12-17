import { HttpMethod } from '@activepieces/pieces-common';
import { createTrigger, TriggerStrategy } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesFormat } from '../common/format';
import { gradesProps } from '../common/props';
import type { GradesList, GradesWebhookDelivery } from '../common/types';
import { gradesWebhooks, type StoredWebhook } from '../common/webhooks';

export const newReviewTrigger = createTrigger({
  auth: gradesAuth,
  name: 'new_review',
  classification: 'READ',
  displayName: 'New Review',
  description: 'Starts the flow when Grades.com finds a new review of the business on Google or another review site.',
  aiMetadata: {
    description:
      'Fires once per new review that Grades.com collects for the chosen business, from Google and the other connected review sites. Each run carries one review with its rating, text, author and site.',
  },
  props: {
    business: gradesProps.business(),
  },
  type: TriggerStrategy.WEBHOOK,
  sampleData: {
    event_id: '5f0c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f',
    event: 'review.created',
    event_created_at: '2026-12-01T15:04:05Z',
    business_id: '8a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    business_name: 'Example Dental',
    review_id: '9d1c2b3a-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    site: 'google',
    site_name: 'Google',
    rating: 5,
    recommendation: null,
    title: null,
    text: 'Friendly team and quick appointment. Highly recommend.',
    text_notice: null,
    author: 'Jane D.',
    published_at: '2026-12-01T14:58:00Z',
    received_at: '2026-12-01T15:04:00Z',
    review_url: 'https://www.google.com/maps/reviews/example',
    reply_text: null,
    reply_date: null,
    sentiment: 'positive',
    removed_at: null,
  },
  async onEnable(context) {
    const webhook = await gradesWebhooks.subscribe({
      auth: context.auth,
      business: context.propsValue.business,
      url: context.webhookUrl,
      events: [EVENT],
    });
    await context.store.put<StoredWebhook>(STORE_KEY, webhook);
  },
  async onDisable(context) {
    const webhook = await context.store.get<StoredWebhook>(STORE_KEY);
    if (webhook?.id) {
      await gradesWebhooks.remove({ auth: context.auth, id: webhook.id });
    }
    await context.store.delete(STORE_KEY);
  },
  async test(context) {
    const response = await gradesClient.request<GradesList<GradesWebhookDelivery>>({
      auth: context.auth,
      method: HttpMethod.GET,
      path: '/webhooks/samples',
      query: { event: EVENT, company: context.propsValue.business },
    });
    return (response.data ?? []).map((delivery) => gradesFormat.reviewEvent({ delivery }));
  },
  async run(context) {
    const webhook = await context.store.get<StoredWebhook>(STORE_KEY);
    if (!webhook?.secret) {
      return [];
    }
    const header = context.payload.headers['x-grades-signature'];
    if (!gradesWebhooks.signatureValid({ secret: webhook.secret, rawBody: context.payload.rawBody, header })) {
      return [];
    }
    const delivery = deliveryOf({ body: context.payload.body });
    if (delivery.type !== EVENT) {
      return [];
    }
    return [gradesFormat.reviewEvent({ delivery })];
  },
});

function deliveryOf({ body }: { body: unknown }): GradesWebhookDelivery {
  if (typeof body !== 'object' || body === null) {
    return {};
  }
  const delivery: GradesWebhookDelivery = body;
  return delivery;
}

const EVENT = 'review.created';
const STORE_KEY = 'grades_new_review_webhook';
