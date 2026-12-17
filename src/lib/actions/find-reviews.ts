import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesFormat } from '../common/format';
import { gradesProps } from '../common/props';
import type { GradesList, GradesReview } from '../common/types';

export const findReviewsAction = createAction({
  auth: gradesAuth,
  name: 'find_reviews',
  classification: 'SEARCH',
  displayName: 'Find Reviews',
  description: 'Search the reviews of a business by text, rating, site and date.',
  audience: 'both',
  aiMetadata: {
    description:
      'Search the reviews Grades.com collected for one business from Google and other review sites, newest first. Filter by text or author, star rating, site, publish date or whether the review still needs a reply. Use Get Review when you already have the review ID. Read-only and safe to retry.',
    idempotent: true,
  },
  props: {
    business: gradesProps.business(),
    search: Property.ShortText({
      displayName: 'Text or Author',
      description: 'Only reviews whose text or author name contains these words.',
      required: false,
    }),
    min_rating: Property.Number({
      displayName: 'Minimum Rating',
      description: 'From 1 to 5 stars.',
      required: false,
    }),
    max_rating: Property.Number({
      displayName: 'Maximum Rating',
      description: 'From 1 to 5 stars.',
      required: false,
    }),
    sites: Property.Array({
      displayName: 'Sites',
      description: 'Only reviews from these review sites, for example google, facebook, bbb or direct. Leave empty for all.',
      required: false,
    }),
    needs_reply: Property.Checkbox({
      displayName: 'Only Reviews That Need a Reply',
      required: false,
      defaultValue: false,
    }),
    published_after: Property.DateTime({
      displayName: 'Published After',
      required: false,
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'How many reviews to return, 1 to 100.',
      required: false,
      defaultValue: 25,
    }),
  },
  async run({ auth, propsValue }) {
    const response = await gradesClient.request<GradesList<GradesReview>>({
      auth,
      method: HttpMethod.GET,
      path: `/companies/${gradesClient.segment({ value: propsValue.business, label: 'Business' })}/reviews`,
      query: {
        s: propsValue.search?.trim() || undefined,
        min_rating: ratingOf({ value: propsValue.min_rating }),
        max_rating: ratingOf({ value: propsValue.max_rating }),
        source_drivers: sitesOf({ value: propsValue.sites }),
        needs_reply: propsValue.needs_reply ? 'true' : undefined,
        published_from: propsValue.published_after || undefined,
        limit: String(Math.min(100, Math.max(1, Math.round(propsValue.limit ?? 25)))),
      },
    });
    return (response.data ?? []).map((value) => gradesFormat.review({ value }));
  },
});

function ratingOf({ value }: { value: number | undefined }): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error('Ratings must be whole numbers from 1 to 5.');
  }
  return String(value);
}

function sitesOf({ value }: { value: unknown[] | undefined }): string | undefined {
  const sites = (value ?? [])
    .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
    .filter((item) => item !== '');
  return sites.length > 0 ? sites.join(',') : undefined;
}
