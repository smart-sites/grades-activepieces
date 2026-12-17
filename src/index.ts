import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { createPiece, PieceCategory } from '@activepieces/pieces-framework';
import { draftReplyAction } from './lib/actions/draft-reply';
import { findReviewsAction } from './lib/actions/find-reviews';
import { getReviewAction } from './lib/actions/get-review';
import { listBusinessesAction } from './lib/actions/list-businesses';
import { replyToReviewAction } from './lib/actions/reply-to-review';
import { sendReviewRequestAction } from './lib/actions/send-review-request';
import { gradesAuth } from './lib/auth';
import { gradesClient } from './lib/common/client';
import { newReviewTrigger } from './lib/triggers/new-review';

export const grades = createPiece({
  displayName: 'Grades.com',
  description:
    'Review management for businesses: get new Google and other reviews, reply, draft replies with Grades.com AI and send review requests.',
  auth: gradesAuth,
  minimumSupportedRelease: '0.92.0',
  logoUrl: 'https://www.grades.com/images/brand-assets/icon-light-on-dark.svg',
  categories: [PieceCategory.MARKETING, PieceCategory.CUSTOMER_SUPPORT],
  authors: ['mikemelen'],
  actions: [
    findReviewsAction,
    getReviewAction,
    replyToReviewAction,
    draftReplyAction,
    sendReviewRequestAction,
    listBusinessesAction,
    createCustomApiCallAction({
      auth: gradesAuth,
      baseUrl: () => gradesClient.baseUrl,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.secret_text}`,
      }),
    }),
  ],
  triggers: [newReviewTrigger],
});
