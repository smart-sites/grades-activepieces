import { createHmac, timingSafeEqual } from 'crypto';
import { HttpMethod } from '@activepieces/pieces-common';
import { gradesClient } from './client';
import type { GradesAuthValue, GradesItem, GradesWebhookEndpoint } from './types';

async function subscribe({
  auth,
  business,
  url,
  events,
}: {
  auth: GradesAuthValue;
  business: string;
  url: string;
  events: string[];
}): Promise<StoredWebhook> {
  const first = await create({ auth, business, url, events });
  if (first.kind === 'created') {
    return first.webhook;
  }
  await remove({ auth, id: first.id });
  const second = await create({ auth, business, url, events });
  if (second.kind === 'created') {
    return second.webhook;
  }
  throw new Error('Grades.com already has a webhook for this flow. Turn the flow off and on again.');
}

async function create({
  auth,
  business,
  url,
  events,
}: {
  auth: GradesAuthValue;
  business: string;
  url: string;
  events: string[];
}): Promise<CreateResult> {
  try {
    const response = await gradesClient.request<GradesItem<GradesWebhookEndpoint>>({
      auth,
      method: HttpMethod.POST,
      path: '/webhooks',
      body: { url, company: business, events, description: 'Activepieces' },
    });
    const endpoint = response.data ?? {};
    if (!endpoint.id) {
      throw new Error('Grades.com did not return a webhook ID. Try turning the flow on again.');
    }
    if (response.meta?.existing || !endpoint.secret) {
      return { kind: 'existing', id: endpoint.id };
    }
    return { kind: 'created', webhook: { id: endpoint.id, secret: endpoint.secret } };
  } catch (error) {
    const failure = gradesClient.failureOf({ error });
    if (failure.status === 409 && failure.endpointId) {
      return { kind: 'existing', id: failure.endpointId };
    }
    throw error;
  }
}

async function remove({ auth, id }: { auth: GradesAuthValue; id: string }): Promise<void> {
  try {
    await gradesClient.request({
      auth,
      method: HttpMethod.DELETE,
      path: `/webhooks/${gradesClient.segment({ value: id, label: 'Webhook ID' })}`,
    });
  } catch (error) {
    const failure = gradesClient.failureOf({ error });
    if (failure.status !== 404 && failure.status !== 401) {
      throw error;
    }
  }
}

function signatureValid({
  secret,
  rawBody,
  header,
}: {
  secret: string;
  rawBody: unknown;
  header: string | undefined;
}): boolean {
  const body = typeof rawBody === 'string' ? rawBody : Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : undefined;
  if (body === undefined || !header) {
    return false;
  }
  const parts = new Map(
    header.split(',').map((pair) => {
      const [key, ...rest] = pair.trim().split('=');
      return [key, rest.join('=')];
    })
  );
  const timestamp = parts.get('t');
  const given = parts.get('v1');
  if (!timestamp || !given) {
    return false;
  }
  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex'));
  const actual = Buffer.from(given);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const gradesWebhooks = { subscribe, remove, signatureValid };

export type StoredWebhook = {
  id: string;
  secret: string;
};

type CreateResult = { kind: 'created'; webhook: StoredWebhook } | { kind: 'existing'; id: string };
