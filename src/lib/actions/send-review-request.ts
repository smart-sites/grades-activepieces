import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gradesAuth } from '../auth';
import { gradesClient } from '../common/client';
import { gradesProps } from '../common/props';
import type { GradesItem } from '../common/types';

export const sendReviewRequestAction = createAction({
  auth: gradesAuth,
  name: 'send_review_request',
  classification: 'WRITE',
  displayName: 'Send Review Request',
  description:
    'Send a real email (or text) to one customer asking for a review, with the business\'s Grades.com campaign.',
  audience: 'both',
  aiMetadata: {
    description:
      'Send one real customer of the business a review request by email, or by text when the customer agreed to texts. This contacts a real person, so only call it when the user explicitly asked to send it to this customer. Ask every customer the same way: never pick only happy customers and never offer anything in return for a review. A Reference makes retries safe: the same Reference never sends twice.',
    idempotent: false,
  },
  props: {
    notice: Property.MarkDown({
      value:
        'This sends a real message to your customer. Ask every customer the same way: do not filter for happy customers and do not offer anything in return for a review.',
    }),
    business: gradesProps.business(),
    name: Property.ShortText({
      displayName: 'Customer Name',
      description: 'Used in the greeting.',
      required: false,
    }),
    email: Property.ShortText({
      displayName: 'Email',
      description: 'The customer\'s email address. Email or phone is required.',
      required: false,
    }),
    phone: Property.ShortText({
      displayName: 'Phone',
      description: 'The customer\'s mobile number, any format. Texts go out only with the customer\'s recorded consent below.',
      required: false,
    }),
    campaign: gradesProps.campaign(),
    external_ref: Property.ShortText({
      displayName: 'Reference (Job or Order ID)',
      description: 'A stable ID such as an order or job number, up to 100 characters. Sending again with the same reference never sends twice.',
      required: false,
    }),
    delay_minutes: Property.Number({
      displayName: 'Delay (Minutes)',
      description: 'Wait this long before sending, 0 to 43,200 (30 days).',
      required: false,
    }),
    channels: Property.StaticMultiSelectDropdown({
      displayName: 'Send By',
      description: "Leave empty to use the campaign's channels. Texts need a Pro or Premium plan and the customer's consent.",
      required: false,
      options: {
        disabled: false,
        options: [
          { label: 'Email', value: 'email' },
          { label: 'Text', value: 'sms' },
        ],
      },
    }),
    sms_consent: Property.Checkbox({
      displayName: 'Customer Agreed to Texts',
      description: 'Turn on only if the customer agreed to receive review texts. Needs Consent Wording and Where They Agreed.',
      required: false,
      defaultValue: false,
    }),
    sms_consent_text: Property.LongText({
      displayName: 'Consent Wording',
      description: 'The exact words the customer agreed to. They must name Grades.com and say how to stop (STOP).',
      required: false,
    }),
    sms_consent_source: Property.ShortText({
      displayName: 'Where They Agreed',
      description: 'For example "Booking form".',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const email = propsValue.email?.trim() ?? '';
    const phone = propsValue.phone?.trim() ?? '';
    if (email === '' && phone === '') {
      throw new Error('An email or a phone is required: fill in Email or Phone.');
    }
    const consentText = propsValue.sms_consent_text?.trim() ?? '';
    const consentSource = propsValue.sms_consent_source?.trim() ?? '';
    if (propsValue.sms_consent && (consentText === '' || consentSource === '')) {
      throw new Error(
        'Customer Agreed to Texts needs Consent Wording and Where They Agreed. Fill in both, or turn Customer Agreed to Texts off.'
      );
    }
    const reference = propsValue.external_ref?.trim() ?? '';
    if (reference.length > 100) {
      throw new Error('Reference can have at most 100 characters.');
    }
    const delay = propsValue.delay_minutes;
    if (delay !== undefined && delay !== null && (!Number.isInteger(delay) || delay < 0 || delay > 43200)) {
      throw new Error('Delay must be a whole number of minutes from 0 to 43,200.');
    }
    const name = propsValue.name?.trim() ?? '';
    const channels = propsValue.channels ?? [];
    const response = await gradesClient.request<GradesItem<GradesReviewRequest>>({
      auth,
      method: HttpMethod.POST,
      path: `/companies/${gradesClient.segment({ value: propsValue.business, label: 'Business' })}/review-requests`,
      body: {
        contact: {
          ...(name !== '' ? { name } : {}),
          ...(email !== '' ? { email } : {}),
          ...(phone !== '' ? { phone } : {}),
          ...(propsValue.sms_consent
            ? { sms_consent: true, sms_consent_text: consentText, sms_consent_source: consentSource }
            : {}),
        },
        ...(propsValue.campaign ? { campaign: propsValue.campaign } : {}),
        ...(reference !== '' ? { external_ref: reference } : {}),
        ...(delay ? { delay_minutes: delay } : {}),
        ...(channels.length > 0 ? { channels } : {}),
      },
    });
    const request = response.data ?? {};
    return {
      request_id: request.id ?? null,
      status: request.status ?? null,
      already_sent: response.meta?.existing ?? false,
      campaign_name: request.campaign?.name ?? null,
      channels: (request.channels ?? []).join(', '),
      held_reason: request.held_reason ?? null,
      note: request.held_message ?? null,
    };
  },
});

type GradesReviewRequest = {
  id?: string;
  status?: string;
  campaign?: { name?: string };
  channels?: string[];
  held_reason?: string;
  held_message?: string;
};
