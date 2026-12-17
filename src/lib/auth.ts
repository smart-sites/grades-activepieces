import { HttpMethod } from '@activepieces/pieces-common';
import { AppConnectionType, PieceAuth } from '@activepieces/pieces-framework';
import { gradesClient } from './common/client';
import type { GradesAuthValue, GradesItem } from './common/types';

async function getMe({ auth }: { auth: GradesAuthValue }): Promise<GradesItem<{ name?: string; email?: string }>> {
  return await gradesClient.request({ auth, method: HttpMethod.GET, path: '/me' });
}

async function validateConnection({ auth }: { auth: GradesAuthValue }) {
  if (!auth.secret_text.trim().startsWith('gk_live_')) {
    return {
      valid: false as const,
      error: `This is not a Grades.com secret API key. Secret keys start with gk_live_; create one at ${gradesClient.connectUrl}.`,
    };
  }
  try {
    await getMe({ auth });
    return { valid: true as const };
  } catch (error) {
    return {
      valid: false as const,
      error: error instanceof Error ? error.message : 'Grades.com could not check this API key.',
    };
  }
}

async function connectionIdentifier({ auth }: { auth: GradesAuthValue }) {
  try {
    const me = await getMe({ auth });
    return me.data?.email ? `Grades.com · ${me.data.email}` : undefined;
  } catch {
    return undefined;
  }
}

export const gradesAuth = PieceAuth.SecretText({
  displayName: 'API Key',
  description: `To get your Grades.com API key:
1. Sign in at [my.grades.com](https://my.grades.com) and open **Reviews MCP > API keys** (or go straight to [my.grades.com/connect](https://my.grades.com/connect)).
2. Create a secret key with the scopes **reviews:read**, **reviews:write** and **companies:read**.
3. Copy the key (it starts with \`gk_live_\`) and paste it here. Grades.com shows it only once.`,
  required: true,
  validate: ({ auth }) =>
    validateConnection({ auth: { type: AppConnectionType.SECRET_TEXT, secret_text: auth } }),
  getConnectionIdentifier: ({ auth }) =>
    connectionIdentifier({ auth: { type: AppConnectionType.SECRET_TEXT, secret_text: auth } }),
});
