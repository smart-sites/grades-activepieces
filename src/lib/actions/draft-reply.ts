import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesProps } from '../common/props';
import type { GradesItem } from '../common/types';

export const draftReplyAction = createAction({
  auth: gradesAuth,
  name: 'draft_reply',
  classification: 'READ',
  displayName: 'Draft Reply with AI',
  description:
    "Write a suggested reply to a review with Grades.com AI, in the business's voice. Nothing is posted or saved.",
  audience: 'both',
  aiMetadata: {
    description:
      'Generate a suggested reply to one review with Grades.com AI, using the business tone and reply rules. It only returns text: nothing is posted or saved, so show the draft to a person or pass it to Reply to Review after approval. Each call uses one AI draft of the plan monthly allowance.',
    idempotent: false,
  },
  props: {
    business: gradesProps.business(),
    review: gradesProps.reviewId(),
    tone: Property.StaticDropdown({
      displayName: 'Tone',
      description: "Leave empty to use the tone set for the business in Grades.com.",
      required: false,
      options: {
        disabled: false,
        options: [
          { label: 'Professional', value: 'professional' },
          { label: 'Friendly', value: 'friendly' },
          { label: 'Apologetic', value: 'apologetic' },
        ],
      },
    }),
    instructions: Property.LongText({
      displayName: 'Instructions',
      description: 'Optional wishes for this reply, for example "mention our new opening hours". Up to 1,000 characters.',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const instructions = propsValue.instructions?.trim() ?? '';
    if (instructions.length > 1000) {
      throw new Error('Instructions can have at most 1,000 characters.');
    }
    const response = await gradesClient.request<GradesItem<GradesDraft>>({
      auth,
      method: HttpMethod.POST,
      path: `/companies/${gradesClient.segment({ value: propsValue.business, label: 'Business' })}/reviews/${gradesClient.segment({ value: propsValue.review, label: 'Review ID' })}/reply-draft`,
      body: {
        ...(propsValue.tone ? { tone: propsValue.tone } : {}),
        ...(instructions !== '' ? { instructions } : {}),
      },
    });
    const draft = response.data ?? {};
    if (!draft.draft) {
      throw new Error('The draft is not ready yet. Try again in a minute.');
    }
    return {
      draft: draft.draft,
      needs_review: draft.needs_review ?? false,
      failed_rules: (draft.failed_rules ?? []).join(', '),
      language: draft.language ?? null,
      remaining_this_month: draft.remaining_this_month ?? null,
    };
  },
});

type GradesDraft = {
  draft?: string;
  needs_review?: boolean;
  failed_rules?: string[];
  language?: string | null;
  remaining_this_month?: number;
};
