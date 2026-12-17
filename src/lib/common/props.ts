import { HttpMethod } from '@activepieces/pieces-common';
import { Property } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from './client';
import { gradesFormat } from './format';
import type { GradesBusiness, GradesCampaign, GradesList } from './types';

function business() {
  return Property.Dropdown({
    auth: gradesAuth,
    displayName: 'Business',
    description: 'The Grades.com business (or location) to use.',
    required: true,
    refreshers: [],
    options: async ({ auth }) => {
      if (!auth) {
        return disabled({ placeholder: 'Connect your Grades.com account first.' });
      }
      try {
        const response = await gradesClient.request<GradesList<GradesBusiness>>({
          auth,
          method: HttpMethod.GET,
          path: '/companies',
        });
        const options = (response.data ?? [])
          .filter((item) => typeof item.uuid === 'string')
          .map((item) => ({ label: gradesFormat.businessLabel({ value: item }) || String(item.uuid), value: String(item.uuid) }));
        if (options.length === 0) {
          return disabled({ placeholder: 'This API key does not reach any business yet. Add or claim your business at my.grades.com.' });
        }
        return { disabled: false, options };
      } catch (error) {
        return disabled({ placeholder: error instanceof Error ? error.message : 'Could not load your businesses.' });
      }
    },
  });
}

function campaign() {
  return Property.Dropdown({
    auth: gradesAuth,
    displayName: 'Campaign',
    description: "Leave empty to use the business's default review request campaign.",
    required: false,
    refreshers: ['business'],
    options: async ({ auth, business }) => {
      if (!auth) {
        return disabled({ placeholder: 'Connect your Grades.com account first.' });
      }
      if (typeof business !== 'string' || business === '') {
        return disabled({ placeholder: 'Choose a business first.' });
      }
      try {
        const response = await gradesClient.request<GradesList<GradesCampaign>>({
          auth,
          method: HttpMethod.GET,
          path: `/companies/${gradesClient.segment({ value: business, label: 'Business' })}/review-requests/campaigns`,
        });
        return {
          disabled: false,
          options: (response.data ?? [])
            .filter((item) => typeof item.id === 'string' && item.status !== 'archived')
            .map((item) => ({ label: item.name ?? String(item.id), value: String(item.id) })),
        };
      } catch (error) {
        return disabled({ placeholder: error instanceof Error ? error.message : 'Could not load campaigns.' });
      }
    },
  });
}

function reviewId() {
  return Property.ShortText({
    displayName: 'Review ID',
    description: 'The review ID, for example from the **New Review** trigger or the **Find Reviews** action.',
    required: true,
  });
}

function disabled({ placeholder }: { placeholder: string }) {
  return { disabled: true, options: [], placeholder };
}

export const gradesProps = { business, campaign, reviewId };
