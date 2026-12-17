import { HttpError, HttpMethod, httpClient } from '@activepieces/pieces-common';
import type { GradesAuthValue, GradesQuery } from './types';

async function request<T>({
  auth,
  method,
  path,
  query = {},
  body,
}: RequestParams & { auth: GradesAuthValue }): Promise<T> {
  const token = auth.secret_text.trim();
  const url = new URL(`${BASE_URL}${path}`);
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== '') {
        url.searchParams.append(key, item);
      }
    }
  }
  try {
    const response = await httpClient.sendRequest<T>({
      method,
      url: url.toString(),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body,
      followRedirects: false,
      retries: 0,
      timeout: 30000,
    });
    return response.body;
  } catch (error) {
    throw gradesError({ error, token });
  }
}

function segment({ value, label }: { value: unknown; label: string }): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text === '') {
    throw new Error(`${label} is required.`);
  }
  return encodeURIComponent(text);
}

function failureOf({ error }: { error: unknown }): GradesFailure {
  if (error instanceof GradesRequestError) {
    return { status: error.status, code: error.code, endpointId: error.endpointId };
  }
  return {};
}

function gradesError({ error, token }: { error: unknown; token: string }): GradesRequestError {
  if (!(error instanceof HttpError)) {
    return new GradesRequestError({
      message: 'Could not reach Grades.com. Try again in a few minutes; if it keeps happening, email support@grades.com.',
    });
  }
  const status = error.response.status;
  const problem = problemOf({ body: error.response.body });
  const detail = redact({ value: problem.detail ?? problem.title, token });
  const field = firstFieldError({ errors: problem.errors });
  const message = [messageFor({ status, detail }), field].filter(Boolean).join(' ');
  return new GradesRequestError({ message, status, code: problem.code, endpointId: problem.endpointId });
}

function messageFor({ status, detail }: { status: number; detail: string | undefined }): string {
  switch (status) {
    case 401:
      return `Grades.com did not accept this API key: it was revoked, has expired or was mistyped (secret keys start with gk_live_). Create a new key at ${CONNECT_URL} and update the connection.`;
    case 402:
      return `${sentence(detail) ?? 'Your Grades.com plan does not include this.'} See ${BILLING_URL}.`;
    case 403:
      return `${sentence(detail) ?? 'This API key is not allowed to do this.'} The key needs the scopes ${SCOPES}; create one at ${CONNECT_URL}.`;
    case 404:
      return sentence(detail) ?? 'Grades.com could not find this business or review, or this API key cannot reach it.';
    case 429:
      return sentence(detail) ?? 'Grades.com is receiving too many requests from this API key. Wait a minute and try again.';
    default:
      if (status >= 500) {
        return 'Grades.com had a problem answering. Try again in a few minutes; if it keeps happening, email support@grades.com.';
      }
      return sentence(detail) ?? `Grades.com answered HTTP ${status}.`;
  }
}

function problemOf({ body }: { body: unknown }): GradesProblem {
  if (typeof body !== 'object' || body === null) {
    return {};
  }
  return {
    title: 'title' in body ? plain({ value: body.title }) : undefined,
    detail: 'detail' in body ? plain({ value: body.detail }) : undefined,
    code: 'code' in body ? plain({ value: body.code }) : undefined,
    errors: 'errors' in body ? body.errors : undefined,
    endpointId: 'endpoint_id' in body ? plain({ value: body.endpoint_id }) : undefined,
  };
}

function firstFieldError({ errors }: { errors: unknown }): string | undefined {
  if (typeof errors !== 'object' || errors === null) {
    return undefined;
  }
  for (const [field, messages] of Object.entries(errors)) {
    const first = plain({ value: Array.isArray(messages) ? messages[0] : messages });
    if (first) {
      return `Check "${field.replace(/^(body|query|path)\./, '')}": ${sentence(first)}`;
    }
  }
  return undefined;
}

function plain({ value }: { value: unknown }): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const text = value.replace(/\s+/g, ' ').trim();
  if (text === '' || /^[{[<]/.test(text)) {
    return undefined;
  }
  return text.length > 300 ? `${text.slice(0, 297)}...` : text;
}

function sentence(text: string | undefined): string | undefined {
  if (!text) {
    return undefined;
  }
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function redact({ value, token }: { value: string | undefined; token: string }): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const withoutToken = token === '' ? value : value.split(token).join('[redacted]');
  return withoutToken.replace(/\bgk_(live|pub)_[A-Za-z0-9_-]+/g, '[redacted]');
}

class GradesRequestError extends Error {
  status?: number;
  code?: string;
  endpointId?: string;

  constructor({ message, status, code, endpointId }: { message: string } & GradesFailure) {
    super(message);
    this.name = 'GradesRequestError';
    this.status = status;
    this.code = code;
    this.endpointId = endpointId;
  }
}

const BASE_URL = 'https://app.grades.com/api/v1';
const CONNECT_URL = 'https://my.grades.com/connect';
const BILLING_URL = 'https://my.grades.com/billing';
const SCOPES = 'reviews:read, reviews:write and companies:read';

export const gradesClient = { request, segment, failureOf, baseUrl: BASE_URL, connectUrl: CONNECT_URL };

type RequestParams = {
  method: HttpMethod;
  path: string;
  query?: GradesQuery;
  body?: unknown;
};

type GradesProblem = {
  title?: string;
  detail?: string;
  code?: string;
  errors?: unknown;
  endpointId?: string;
};

type GradesFailure = {
  status?: number;
  code?: string;
  endpointId?: string;
};
