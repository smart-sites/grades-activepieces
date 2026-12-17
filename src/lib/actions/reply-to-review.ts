import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesProps } from '../common/props';
import type { GradesItem } from '../common/types';

export const replyToReviewAction = createAction({
  auth: gradesAuth,
  name: 'reply_to_review',
  classification: 'WRITE',
  displayName: 'Reply to Review',
  description:
    'Post a public reply to a review. Google replies go live on Google; for other sites the reply is saved in Grades.com with a link to paste it.',
  audience: 'both',
  aiMetadata: {
    description:
      'Publish a reply to one review as the business. On Google the reply is posted publicly right away; on sites without a reply API it is saved with a link for the owner to paste it. Only call it when the user approved this exact text. Use Draft Reply to get a suggestion without posting anything. Fails on a review that already has a reply unless Replace Existing Reply is on.',
    idempotent: false,
  },
  props: {
    business: gradesProps.business(),
    review: gradesProps.reviewId(),
    text: Property.LongText({
      displayName: 'Reply',
      description: 'The reply, up to 4,000 characters. It is posted publicly under the business name.',
      required: true,
    }),
    publish: Property.Checkbox({
      displayName: 'Post to the Review Site',
      description: 'Post the reply on the review site when it allows replies (Google). Turn off to only save it in Grades.com.',
      required: false,
      defaultValue: true,
    }),
    replace: Property.Checkbox({
      displayName: 'Replace Existing Reply',
      description: 'Overwrite a reply the review already has.',
      required: false,
      defaultValue: false,
    }),
  },
  async run({ auth, propsValue }) {
    const text = propsValue.text.trim();
    if (text === '') {
      throw new Error('Reply is required.');
    }
    const response = await gradesClient.request<GradesItem<GradesReply>>({
      auth,
      method: HttpMethod.POST,
      path: `/companies/${gradesClient.segment({ value: propsValue.business, label: 'Business' })}/reviews/${gradesClient.segment({ value: propsValue.review, label: 'Review ID' })}/reply`,
      body: {
        text,
        publish: propsValue.publish ?? true,
        replace: propsValue.replace ?? false,
      },
    });
    const reply = response.data ?? {};
    return {
      review_id: reply.review_uuid ?? propsValue.review,
      status: reply.status ?? null,
      posted_to_site: reply.pushed_to_source ?? false,
      site: reply.site ?? null,
      site_name: reply.source_name ?? null,
      text: reply.text ?? text,
      posted_at: reply.synced_at ?? null,
      paste_reply_url: reply.manual_url ?? null,
      error: reply.push_error ?? null,
    };
  },
});

type GradesReply = {
  review_uuid?: string;
  text?: string;
  status?: string;
  pushed_to_source?: boolean;
  site?: string;
  source_name?: string;
  synced_at?: string | null;
  manual_url?: string | null;
  push_error?: string | null;
};
