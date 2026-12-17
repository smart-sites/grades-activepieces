import { HttpMethod } from '@activepieces/pieces-common';
import { createAction } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesFormat } from '../common/format';
import type { GradesBusiness, GradesList } from '../common/types';

export const listBusinessesAction = createAction({
  auth: gradesAuth,
  name: 'list_businesses',
  classification: 'SEARCH',
  displayName: 'List Businesses',
  description: 'List the Grades.com businesses and locations this API key can reach.',
  audience: 'both',
  aiMetadata: {
    description:
      'List the businesses and locations the connected Grades.com account can manage, with their IDs. Call this first to find the business ID the review actions need. Read-only and safe to retry.',
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    const response = await gradesClient.request<GradesList<GradesBusiness>>({
      auth,
      method: HttpMethod.GET,
      path: '/companies',
    });
    return (response.data ?? []).map((value) => gradesFormat.business({ value }));
  },
});
