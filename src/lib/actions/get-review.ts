import { HttpMethod } from '@activepieces/pieces-common';
import { createAction } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesFormat } from '../common/format';
import { gradesProps } from '../common/props';
import type { GradesItem, GradesReview } from '../common/types';

export const getReviewAction = createAction({
  auth: gradesAuth,
  name: 'get_review',
  classification: 'READ',
  displayName: 'Get Review',
  description: 'Get one review with its rating, text and reply.',
  audience: 'both',
  aiMetadata: {
    description:
      'Fetch a single review of a Grades.com business by its review ID, including the rating, text and any reply. Use Find Reviews instead to search by rating, text or date. Read-only and safe to retry.',
    idempotent: true,
  },
  props: {
    business: gradesProps.business(),
    review: gradesProps.reviewId(),
  },
  async run({ auth, propsValue }) {
    const response = await gradesClient.request<GradesItem<GradesReview>>({
      auth,
      method: HttpMethod.GET,
      path: `/companies/${gradesClient.segment({ value: propsValue.business, label: 'Business' })}/reviews/${gradesClient.segment({ value: propsValue.review, label: 'Review ID' })}`,
    });
    return gradesFormat.review({ value: response.data });
  },
});
