import { OAuth2Client } from 'google-auth-library';
import { getEnv } from '../config/env.js';

let client: OAuth2Client | null = null;

function getClient(): OAuth2Client {
  if (client) return client;
  const env = getEnv();
  client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  return client;
}

export interface GoogleProfile {
  googleId: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

/**
 * Exchange the Google authorization code for tokens and verify the ID token.
 * The frontend supplies `redirectUri` and (optionally) `codeVerifier` so this
 * works for both PKCE and confidential-client flows.
 */
export async function exchangeGoogleAuthCode(args: {
  code: string;
  redirectUri: string;
  codeVerifier?: string;
}): Promise<GoogleProfile> {
  const env = getEnv();
  const c = getClient();
  const { tokens } = await c.getToken({
    code: args.code,
    redirect_uri: args.redirectUri,
    codeVerifier: args.codeVerifier,
  });
  if (!tokens.id_token) {
    throw new Error('Google did not return an id_token');
  }
  const ticket = await c.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new Error('Google id_token missing required claims');
  }
  return {
    googleId: payload.sub,
    email: payload.email,
    emailVerified: !!payload.email_verified,
    name: payload.name,
  };
}
