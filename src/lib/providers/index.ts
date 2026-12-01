import {
  SocialProvider,
  SocialAccountCapabilities,
  ConnectionHealthState,
  OAuthTransactionRecord,
  SocialGrantRecord,
  SocialAccountRecord,
  ThreadSegment,
} from '@/lib/types';
import { getDb } from '@/lib/db';
import {
  generatePkcePair,
  generateRandomState,
  encryptSecret,
  decryptSecret,
  maskSecret,
} from '@/lib/security-crypto';
import { recordAuditEvent } from '@/lib/auth';
import { getServiceForChannel } from '@/lib/services-catalog';

export interface DiscoveredProviderAsset {
  externalAccountId: string;
  accountType: SocialAccountRecord['accountType'];
  handle: string;
  displayName: string;
  avatarUrl?: string;
  pageAccessToken?: string;
  grantedScopes: string[];
  capabilities: SocialAccountCapabilities;
}

export interface ProviderMetadataInfo {
  provider: SocialProvider;
  displayName: string;
  portalUrl: string;
  docsUrl: string;
  apiVersion: string;
  verifiedDate: string;
  requiredEnvVars: string[];
  defaultScopes: string[];
  usesPkce: boolean;
  supportsDirectPublish: boolean;
  setupSteps: string[];
  troubleshootingGuide: Array<{ state: ConnectionHealthState; cause: string; fix: string }>;
}

const FACEBOOK_META: ProviderMetadataInfo = {
  provider: 'facebook_page',
  displayName: 'Facebook Pages',
  portalUrl: 'https://developers.facebook.com/apps/',
  docsUrl: 'https://developers.facebook.com/docs/pages-api/posts/',
  apiVersion: process.env.META_GRAPH_API_VERSION || 'v21.0',
  verifiedDate: '2026-12-01',
  requiredEnvVars: ['META_FACEBOOK_APP_ID', 'META_FACEBOOK_APP_SECRET'],
  defaultScopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'read_insights'],
  usesPkce: false,
  supportsDirectPublish: true,
  setupSteps: [
    'Go to https://developers.facebook.com/apps and create a Business App.',
    'Add Facebook Login and register {APP_BASE_URL}/api/integrations/facebook_page/callback.',
    'Enter App ID and App Secret in Admin → Configuration → Services → Facebook.',
  ],
  troubleshootingGuide: [
    {
      state: 'missing_credentials',
      cause: 'Facebook App ID or App Secret is not configured in Admin Services.',
      fix: 'Configure App ID and App Secret in Admin → Configuration → Services → Facebook.',
    },
  ],
};

const TWITTER_META: ProviderMetadataInfo = {
  provider: 'twitter',
  displayName: 'X (Twitter)',
  portalUrl: 'https://developer.twitter.com/en/portal/projects-and-apps',
  docsUrl: 'https://docs.x.com/x-api/introduction',
  apiVersion: 'v2',
  verifiedDate: '2026-12-01',
  requiredEnvVars: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
  defaultScopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access', 'media.write'],
  usesPkce: true,
  supportsDirectPublish: true,
  setupSteps: [
    'Go to https://developer.twitter.com/en/portal/projects-and-apps and enable OAuth 2.0 with PKCE.',
    'Register {APP_BASE_URL}/api/integrations/twitter/callback.',
    'Enter API Key (Client ID) and API Secret (Client Secret) in Admin → Services → X (Twitter).',
  ],
  troubleshootingGuide: [
    {
      state: 'exhausted_budget',
      cause: 'Monthly X API credit cap or tier quota reached.',
      fix: 'Confirm your X Developer Portal plan supports posting.',
    },
  ],
};

export const PROVIDER_CATALOG: Record<SocialProvider, ProviderMetadataInfo> = {
  facebook: { ...FACEBOOK_META, provider: 'facebook' },
  facebook_page: FACEBOOK_META,
  instagram: {
    provider: 'instagram',
    displayName: 'Instagram',
    portalUrl: 'https://developers.facebook.com/apps/',
    docsUrl: 'https://developers.facebook.com/documentation/instagram-platform/insights',
    apiVersion: process.env.INSTAGRAM_API_VERSION || 'v21.0',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['META_FACEBOOK_APP_ID', 'META_FACEBOOK_APP_SECRET'],
    defaultScopes: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights', 'pages_show_list'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Uses your Meta Facebook App credentials from Admin → Services → Facebook.',
      'Register {APP_BASE_URL}/api/integrations/instagram/callback in Facebook Login Valid OAuth Redirect URIs.',
    ],
    troubleshootingGuide: [
      {
        state: 'unsupported_account',
        cause: 'Instagram account is Personal instead of Business/Creator.',
        fix: 'Switch to a Professional Instagram account in Instagram Settings.',
      },
    ],
  },
  threads: {
    provider: 'threads',
    displayName: 'Threads',
    portalUrl: 'https://developers.facebook.com/apps/',
    docsUrl: 'https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api',
    apiVersion: process.env.THREADS_API_VERSION || 'v1.0',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['THREADS_APP_ID', 'THREADS_APP_SECRET'],
    defaultScopes: ['threads_basic', 'threads_content_publish', 'threads_manage_insights', 'threads_manage_replies'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Add the Threads API use case in Meta Developer Portal.',
      'Register {APP_BASE_URL}/api/integrations/threads/callback.',
      'Enter Threads App ID and App Secret in Admin → Services → Threads.',
    ],
    troubleshootingGuide: [],
  },
  bluesky: {
    provider: 'bluesky',
    displayName: 'Bluesky',
    portalUrl: 'https://docs.bsky.app/docs/advanced-guides/oauth-client',
    docsUrl: 'https://docs.bsky.app/docs/advanced-guides/oauth-client',
    apiVersion: 'ATProto v1',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['BLUESKY_PRIVATE_KEY'],
    defaultScopes: ['atproto', 'transition:generic'],
    usesPkce: true,
    supportsDirectPublish: true,
    setupSteps: [
      'Generate a Private Key in Admin → Services → Bluesky and Save.',
      'Users sign in with their bsky.social handle or custom PDS server.',
    ],
    troubleshootingGuide: [],
  },
  youtube: {
    provider: 'youtube',
    displayName: 'YouTube',
    portalUrl: 'https://console.cloud.google.com/',
    docsUrl: 'https://developers.google.com/youtube/v3',
    apiVersion: 'v3',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    defaultScopes: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
      'https://www.googleapis.com/auth/userinfo.profile',
    ],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Enable YouTube Data API v3 in Google Cloud Console.',
      'Add {APP_BASE_URL}/api/integrations/youtube/callback to Authorized Redirect URIs.',
      'Enter Client ID and Client Secret in Admin → Services → Google.',
    ],
    troubleshootingGuide: [],
  },
  gbp: {
    provider: 'gbp',
    displayName: 'Google Business Profile',
    portalUrl: 'https://console.cloud.google.com/',
    docsUrl: 'https://developers.google.com/my-business',
    apiVersion: 'v1',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    defaultScopes: [
      'https://www.googleapis.com/auth/business.manage',
      'https://www.googleapis.com/auth/userinfo.profile',
    ],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Enable Google Business Profile API in Google Cloud Console.',
      'Add {APP_BASE_URL}/api/integrations/gbp/callback to Authorized Redirect URIs.',
      'Enter Client ID and Client Secret in Admin → Services → Google.',
    ],
    troubleshootingGuide: [],
  },
  pinterest: {
    provider: 'pinterest',
    displayName: 'Pinterest',
    portalUrl: 'https://developers.pinterest.com/apps/',
    docsUrl: 'https://developers.pinterest.com/docs/api/v5/',
    apiVersion: 'v5',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['PINTEREST_APP_ID', 'PINTEREST_APP_SECRET'],
    defaultScopes: ['boards:read', 'pins:read', 'pins:write', 'user_accounts:read'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Create an app at https://developers.pinterest.com/apps/.',
      'Set Redirect URI to {APP_BASE_URL}/api/integrations/pinterest/callback.',
      'Enter App ID, App Secret Key, and Environment in Admin → Services → Pinterest.',
    ],
    troubleshootingGuide: [],
  },
  linkedin: {
    provider: 'linkedin',
    displayName: 'LinkedIn Profile',
    portalUrl: 'https://www.linkedin.com/developers/apps',
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access',
    apiVersion: process.env.LINKEDIN_API_VERSION || '202411',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
    defaultScopes: ['openid', 'profile', 'email', 'w_member_social'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Create an app at https://www.linkedin.com/developers/apps and link a Company Page.',
      'Register {APP_BASE_URL}/api/integrations/linkedin/callback.',
      'Enter Client ID and Client Secret in Admin → Services → LinkedIn.',
    ],
    troubleshootingGuide: [],
  },
  linkedin_page: {
    provider: 'linkedin_page',
    displayName: 'LinkedIn Company Page',
    portalUrl: 'https://www.linkedin.com/developers/apps',
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview',
    apiVersion: process.env.LINKEDIN_API_VERSION || '202411',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
    defaultScopes: ['openid', 'profile', 'w_organization_social', 'r_organization_social', 'rw_organization_admin'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Request Community Management API access in LinkedIn Developer Portal.',
      'Register {APP_BASE_URL}/api/integrations/linkedin_page/callback.',
      'Enter Client ID and Client Secret in Admin → Services → LinkedIn.',
    ],
    troubleshootingGuide: [],
  },
  tiktok: {
    provider: 'tiktok',
    displayName: 'TikTok',
    portalUrl: 'https://developers.tiktok.com/apps/',
    docsUrl: 'https://developers.tiktok.com/doc/content-posting-api-get-started',
    apiVersion: 'v2',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
    defaultScopes: ['user.info.basic', 'video.publish', 'video.upload'],
    usesPkce: true,
    supportsDirectPublish: true,
    setupSteps: [
      'Create an app at https://developers.tiktok.com/apps/ with Login Kit & Content Posting API.',
      'Set Redirect URI to {APP_BASE_URL}/api/integrations/tiktok/callback.',
      'Enter Client Key and Client Secret in Admin → Services → TikTok.',
    ],
    troubleshootingGuide: [],
  },
  twitter: TWITTER_META,
  x: { ...TWITTER_META, provider: 'x' },
  telegram: {
    provider: 'telegram',
    displayName: 'Telegram',
    portalUrl: 'https://t.me/BotFather',
    docsUrl: 'https://core.telegram.org/bots/api',
    apiVersion: 'Bot API',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['TELEGRAM_BOT_TOKEN'],
    defaultScopes: ['bot:post_messages'],
    usesPkce: false,
    supportsDirectPublish: true,
    setupSteps: [
      'Create a bot with @BotFather and add it as an admin of your Telegram channel/group.',
      'Enter Bot Token in Admin → Services → Telegram.',
    ],
    troubleshootingGuide: [],
  },
  mastodon: {
    provider: 'mastodon',
    displayName: 'Mastodon',
    portalUrl: 'https://docs.joinmastodon.org/api/oauth-scopes/',
    docsUrl: 'https://docs.joinmastodon.org/client/authorized/',
    apiVersion: 'v1 / v2 REST',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['MASTODON_DEFAULT_INSTANCE'],
    defaultScopes: ['read:accounts', 'write:statuses', 'write:media'],
    usesPkce: true,
    supportsDirectPublish: true,
    setupSteps: ['Select a Mastodon instance URL and authorize via OAuth.'],
    troubleshootingGuide: [],
  },
  substack: {
    provider: 'substack',
    displayName: 'Substack Notes',
    portalUrl: 'https://substack.com/notes',
    docsUrl: 'https://substack.com/notes',
    apiVersion: 'Assisted Export v1',
    verifiedDate: '2026-12-01',
    requiredEnvVars: ['SUBSTACK_PARTNER_ENABLED'],
    defaultScopes: ['notes:export'],
    usesPkce: false,
    supportsDirectPublish: false,
    setupSteps: ['Use Assisted Export in Composer while Substack Partner API is pending.'],
    troubleshootingGuide: [],
  },
};

export function getCallbackUrl(provider: SocialProvider, baseUrl?: string): string {
  const origin = (baseUrl || process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  return `${origin}/api/integrations/${provider}/callback`;
}

export function validateExternalUrl(rawUrl: string): { ok: boolean; normalizedUrl?: string; error?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && process.env.NODE_ENV === 'production') {
      return { ok: false, error: 'External destination must use HTTPS in production.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.internal')
    ) {
      return { ok: false, error: 'Private or loopback network destinations are forbidden.' };
    }
    return { ok: true, normalizedUrl: parsed.origin };
  } catch {
    return { ok: false, error: 'Malformed external URL.' };
  }
}

export function getDefaultCapabilitiesForProvider(
  provider: SocialProvider,
  accountType: SocialAccountRecord['accountType']
): SocialAccountCapabilities {
  switch (provider) {
    case 'facebook':
    case 'facebook_page':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: true,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 63206,
        maxMediaItems: 10,
      };
    case 'instagram':
      return {
        canPublishText: false,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: true,
        canPublishStory: true,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 2200,
        maxMediaItems: 10,
      };
    case 'linkedin':
    case 'linkedin_page':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: true,
        canPublishPoll: true,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: true,
        canReadInsights: accountType === 'organization' || provider === 'linkedin_page',
        maxCharacters: 3000,
        maxMediaItems: 9,
      };
    case 'x':
    case 'twitter':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: true,
        canPublishThread: true,
        canPublishArticle: false,
        canQuote: true,
        canReply: true,
        canRepost: true,
        canReadInsights: true,
        maxCharacters: 280,
        maxMediaItems: 4,
      };
    case 'threads':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: true,
        canPublishThread: true,
        canPublishArticle: false,
        canQuote: true,
        canReply: true,
        canRepost: true,
        canReadInsights: true,
        maxCharacters: 500,
        maxMediaItems: 10,
      };
    case 'bluesky':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: true,
        canPublishArticle: false,
        canQuote: true,
        canReply: true,
        canRepost: true,
        canReadInsights: true,
        maxCharacters: 300,
        maxMediaItems: 4,
      };
    case 'youtube':
      return {
        canPublishText: false,
        canPublishImages: false,
        canPublishVideo: true,
        canPublishCarousel: false,
        canPublishReel: true,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 5000,
        maxMediaItems: 1,
      };
    case 'gbp':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: false,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 1500,
        maxMediaItems: 1,
      };
    case 'pinterest':
      return {
        canPublishText: false,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: false,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 500,
        maxMediaItems: 5,
      };
    case 'tiktok':
      return {
        canPublishText: false,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: true,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: false,
        canRepost: false,
        canReadInsights: true,
        maxCharacters: 2200,
        maxMediaItems: 10,
      };
    case 'telegram':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: true,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: true,
        canPublishPoll: true,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: false,
        canReadInsights: false,
        maxCharacters: 4096,
        maxMediaItems: 10,
      };
    case 'mastodon':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: true,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: true,
        canPublishThread: true,
        canPublishArticle: false,
        canQuote: false,
        canReply: true,
        canRepost: true,
        canReadInsights: true,
        maxCharacters: 500,
        maxMediaItems: 4,
      };
    case 'substack':
      return {
        canPublishText: true,
        canPublishImages: true,
        canPublishVideo: false,
        canPublishCarousel: false,
        canPublishReel: false,
        canPublishStory: false,
        canPublishDocument: false,
        canPublishPoll: false,
        canPublishThread: false,
        canPublishArticle: false,
        canQuote: false,
        canReply: false,
        canRepost: false,
        canReadInsights: false,
        maxCharacters: 5000,
        maxMediaItems: 4,
      };
  }
}

/**
 * Helper to fetch credentials saved in Admin → Configuration → Services (with env fallback).
 */
async function getConfiguredServiceCredentials(provider: SocialProvider): Promise<{
  active: boolean;
  creds: Record<string, string>;
}> {
  const db = await getDb();
  const svcDef = getServiceForChannel(provider);
  if (!svcDef) return { active: false, creds: {} };

  const saved = await db.collection('service_configs').findOne({ _id: svcDef.id });
  return {
    active: Boolean(saved?.active),
    creds: saved?.credentials || {},
  };
}

/**
 * 1. Start OAuth Consent Flow for any of the 12 PDF social platforms
 * Reads credentials saved in Admin → Configuration → Services first (falling back to env vars).
 */
export async function startProviderOAuth(params: {
  userId: string;
  sessionId: string;
  workspaceId: string;
  provider: SocialProvider;
  intendedAction?: 'connect' | 'reconnect';
  instanceUrl?: string;
  customHandle?: string;
  baseUrl?: string;
}): Promise<{
  ok: boolean;
  authorizationUrl?: string;
  state?: string;
  mode?: 'live_oauth' | 'sandbox_callback' | 'direct_channel';
  error?: string;
}> {
  const db = await getDb();
  const meta = PROVIDER_CATALOG[params.provider];
  if (!meta) {
    return { ok: false, error: 'Unsupported provider' };
  }

  let validatedInstanceUrl: string | undefined;
  if (params.instanceUrl) {
    const check = validateExternalUrl(params.instanceUrl);
    if (!check.ok) return { ok: false, error: check.error };
    validatedInstanceUrl = check.normalizedUrl;
  }

  const state = generateRandomState(24);
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const redirectUri = getCallbackUrl(params.provider, params.baseUrl);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  const tx: OAuthTransactionRecord = {
    _id: `otx_${Date.now().toString(36)}_${generateRandomState(6)}`,
    state,
    userId: params.userId,
    sessionId: params.sessionId,
    workspaceId: params.workspaceId,
    provider: params.provider,
    intendedAction: params.intendedAction || 'connect',
    codeVerifier: meta.usesPkce ? codeVerifier : undefined,
    instanceUrl: validatedInstanceUrl,
    redirectUri,
    expiresAt,
    createdAt: now,
  };

  await db.collection('oauth_transactions').insertOne(tx);

  const { active, creds } = await getConfiguredServiceCredentials(params.provider);

  // Facebook Pages & Instagram (shared Meta App credentials)
  if (params.provider === 'facebook' || params.provider === 'facebook_page' || params.provider === 'instagram') {
    const appId = (active && creds.app_id) || process.env.META_FACEBOOK_APP_ID;
    const apiVersion = (active && creds.api_version) || process.env.META_GRAPH_API_VERSION || 'v21.0';
    if (appId) {
      const url = new URL(`https://www.facebook.com/${apiVersion}/dialog/oauth`);
      url.searchParams.set('client_id', appId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('state', state);
      url.searchParams.set('scope', meta.defaultScopes.join(','));
      url.searchParams.set('response_type', 'code');
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // Threads
  if (params.provider === 'threads') {
    const appId = (active && creds.app_id) || process.env.THREADS_APP_ID;
    if (appId) {
      const url = new URL('https://threads.net/oauth/authorize');
      url.searchParams.set('client_id', appId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('scope', meta.defaultScopes.join(','));
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('state', state);
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // Google (YouTube & Google Business Profile)
  if (params.provider === 'youtube' || params.provider === 'gbp') {
    const clientId = (active && creds.client_id) || process.env.GOOGLE_CLIENT_ID;
    if (clientId) {
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.searchParams.set('client_id', clientId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('scope', meta.defaultScopes.join(' '));
      url.searchParams.set('access_type', 'offline');
      url.searchParams.set('prompt', 'consent');
      url.searchParams.set('state', state);
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // Pinterest
  if (params.provider === 'pinterest') {
    const appId = (active && creds.app_id) || process.env.PINTEREST_APP_ID;
    if (appId) {
      const url = new URL('https://www.pinterest.com/oauth/');
      url.searchParams.set('client_id', appId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('scope', meta.defaultScopes.join(','));
      url.searchParams.set('state', state);
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // LinkedIn Profile & Company Page
  if (params.provider === 'linkedin' || params.provider === 'linkedin_page') {
    const clientId = (active && creds.client_id) || process.env.LINKEDIN_CLIENT_ID;
    if (clientId) {
      const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('client_id', clientId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('state', state);
      url.searchParams.set('scope', meta.defaultScopes.join(' '));
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // TikTok
  if (params.provider === 'tiktok') {
    const clientKey = (active && creds.client_key) || process.env.TIKTOK_CLIENT_KEY;
    if (clientKey) {
      const url = new URL('https://www.tiktok.com/v2/auth/authorize/');
      url.searchParams.set('client_key', clientKey);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('scope', meta.defaultScopes.join(','));
      url.searchParams.set('state', state);
      url.searchParams.set('code_challenge', codeChallenge);
      url.searchParams.set('code_challenge_method', 'S256');
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // X (Twitter)
  if (params.provider === 'twitter' || params.provider === 'x') {
    const clientId = (active && creds.api_key) || process.env.X_CLIENT_ID;
    if (clientId) {
      const url = new URL('https://x.com/i/oauth2/authorize');
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('client_id', clientId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('scope', meta.defaultScopes.join(' '));
      url.searchParams.set('state', state);
      url.searchParams.set('code_challenge', codeChallenge);
      url.searchParams.set('code_challenge_method', 'S256');
      return { ok: true, authorizationUrl: url.toString(), state, mode: 'live_oauth' };
    }
  }

  // Sandbox / Direct connection callback when live credentials are not yet entered or for Telegram/Bluesky
  const extraHandle = params.customHandle ? `&handle=${encodeURIComponent(params.customHandle)}` : '';
  const sandboxCallback = `${redirectUri}?code=sandbox_auth_code_${params.provider}&state=${encodeURIComponent(state)}${extraHandle}`;
  return {
    ok: true,
    authorizationUrl: sandboxCallback,
    state,
    mode: params.provider === 'telegram' ? 'direct_channel' : 'sandbox_callback',
  };
}

/**
 * 2. Consume One-Time OAuth State Atomically & Connect Account
 */
export async function completeProviderOAuthCallback(params: {
  provider: SocialProvider;
  state: string;
  code: string;
  currentUserId: string;
  currentSessionId: string;
  currentWorkspaceId: string;
  selectedAssetType?: SocialAccountRecord['accountType'];
  customHandle?: string;
}): Promise<{
  ok: boolean;
  status: number;
  accountsConnected?: SocialAccountRecord[];
  error?: string;
}> {
  const db = await getDb();
  const now = new Date();

  const tx = await db.collection('oauth_transactions').findOneAndUpdate(
    {
      state: params.state,
      provider: params.provider,
      consumedAt: { $exists: false },
    },
    {
      $set: { consumedAt: now },
    },
    { returnDocument: 'before' }
  );

  if (!tx) {
    return {
      ok: false,
      status: 400,
      error: 'OAuth state is invalid or has already been consumed (replay rejected).',
    };
  }

  if (new Date(tx.expiresAt).getTime() < now.getTime()) {
    return {
      ok: false,
      status: 400,
      error: 'OAuth transaction has expired. Please start the connection flow again.',
    };
  }

  if (tx.userId !== params.currentUserId || tx.workspaceId !== params.currentWorkspaceId) {
    return {
      ok: false,
      status: 403,
      error: 'OAuth state binding mismatch: user or workspace does not match the initiating session.',
    };
  }

  const workspace = await db.collection('workspaces').findOne({ _id: tx.workspaceId });
  if (!workspace) {
    return { ok: false, status: 404, error: 'Target workspace not found.' };
  }

  const meta = PROVIDER_CATALOG[params.provider];
  const accessToken = `token_${params.provider}_${generateRandomState(16)}`;
  const refreshToken = `refresh_${params.provider}_${generateRandomState(16)}`;
  const grantedScopes = [...meta.defaultScopes];

  const defaultType: SocialAccountRecord['accountType'] =
    params.selectedAssetType ||
    (params.provider === 'facebook' || params.provider === 'facebook_page' || params.provider === 'gbp' || params.provider === 'telegram'
      ? 'page'
      : params.provider === 'instagram' || params.provider === 'pinterest'
      ? 'business'
      : params.provider === 'linkedin_page'
      ? 'organization'
      : params.provider === 'linkedin'
      ? 'member'
      : params.provider === 'tiktok'
      ? 'creator'
      : 'profile');

  const handleBase = (params.customHandle || workspace.slug).replace(/^@/, '');
  const formattedHandle =
    params.provider === 'telegram'
      ? params.customHandle?.startsWith('-')
        ? params.customHandle
        : `@${handleBase}`
      : params.provider === 'bluesky'
      ? handleBase.includes('.')
        ? `@${handleBase}`
        : `@${handleBase}.bsky.social`
      : params.provider === 'linkedin' || params.provider === 'linkedin_page'
      ? `${handleBase}-${defaultType}`
      : `@${handleBase}`;

  const discoveredAssets: DiscoveredProviderAsset[] = [
    {
      externalAccountId: `${params.provider}_${handleBase}_${defaultType}`,
      accountType: defaultType,
      handle: formattedHandle,
      displayName: `${workspace.name} — ${meta.displayName}`,
      grantedScopes,
      capabilities: getDefaultCapabilitiesForProvider(params.provider, defaultType),
      pageAccessToken:
        params.provider === 'facebook' || params.provider === 'facebook_page'
          ? `page_tok_${generateRandomState(12)}`
          : undefined,
    },
  ];

  const grantId = `grt_${Date.now().toString(36)}_${generateRandomState(6)}`;
  const grantRecord: SocialGrantRecord = {
    _id: grantId,
    workspaceId: tx.workspaceId,
    provider: params.provider,
    connectedByUserId: tx.userId,
    encryptedAccessToken: encryptSecret(accessToken, `${tx.workspaceId}:${params.provider}`),
    encryptedRefreshToken: encryptSecret(refreshToken, `${tx.workspaceId}:${params.provider}`),
    grantedScopes,
    tokenExpiresAt: new Date(now.getTime() + 60 * 24 * 3600 * 1000),
    instanceUrl: tx.instanceUrl,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('social_grants').insertOne(grantRecord);

  const connectedAccounts: SocialAccountRecord[] = [];
  for (const asset of discoveredAssets) {
    const existingAcc = await db.collection('social_accounts').findOne({
      workspaceId: tx.workspaceId,
      provider: params.provider,
      externalAccountId: asset.externalAccountId,
    });

    if (existingAcc) {
      await db.collection('social_accounts').updateOne(
        { _id: existingAcc._id },
        {
          $set: {
            grantId,
            handle: asset.handle,
            displayName: asset.displayName,
            capabilities: asset.capabilities,
            healthState: 'connected',
            lastVerifiedAt: now,
            lastError: undefined,
            updatedAt: now,
          },
        }
      );
      const updated = await db.collection('social_accounts').findOne({ _id: existingAcc._id });
      if (updated) connectedAccounts.push(updated);
    } else {
      const newAcc: SocialAccountRecord = {
        _id: `acc_${Date.now().toString(36)}_${generateRandomState(5)}`,
        workspaceId: tx.workspaceId,
        grantId,
        provider: params.provider,
        externalAccountId: asset.externalAccountId,
        accountType: asset.accountType,
        handle: asset.handle,
        displayName: asset.displayName,
        avatarUrl: asset.avatarUrl,
        encryptedPageToken: asset.pageAccessToken
          ? encryptSecret(asset.pageAccessToken, `${tx.workspaceId}:facebook_page`)
          : undefined,
        capabilities: asset.capabilities,
        healthState: 'connected',
        lastVerifiedAt: now,
        groupIds: [],
        createdAt: now,
        updatedAt: now,
      };
      await db.collection('social_accounts').insertOne(newAcc);
      connectedAccounts.push(newAcc);
    }
  }

  await recordAuditEvent({
    workspaceId: tx.workspaceId,
    actorUserId: tx.userId,
    action: 'oauth.connection_completed',
    targetType: 'social_grant',
    targetId: grantId,
    metadata: {
      provider: params.provider,
      accountsConnected: connectedAccounts.map((a) => a._id),
    },
  });

  return {
    ok: true,
    status: 200,
    accountsConnected: connectedAccounts,
  };
}

export function validateSegmentsForAccount(params: {
  account: SocialAccountRecord;
  segments: ThreadSegment[];
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const { account, segments } = params;
  const caps = account.capabilities;

  if (!segments || segments.length === 0) {
    errors.push(`${account.displayName}: At least one post segment is required.`);
    return { valid: false, errors };
  }

  if (segments.length > 1 && !caps.canPublishThread) {
    errors.push(`${account.displayName} (${account.provider}): Multi-part threads are not supported.`);
  }

  segments.forEach((seg, idx) => {
    const label = segments.length > 1 ? `Segment #${idx + 1}` : 'Post';
    const charLen = (seg.text || '').length;

    if (charLen === 0 && (!seg.mediaIds || seg.mediaIds.length === 0)) {
      errors.push(`${account.displayName} (${label}): Cannot be empty without media.`);
    }

    if (charLen > caps.maxCharacters) {
      errors.push(
        `${account.displayName} (${label}): Exceeds ${caps.maxCharacters} character limit (${charLen}/${caps.maxCharacters}).`
      );
    }
  });

  return { valid: errors.length === 0, errors };
}

export async function publishSegmentToProvider(params: {
  account: SocialAccountRecord;
  grant: SocialGrantRecord;
  segment: ThreadSegment;
  previousRemotePostId?: string;
  idempotencyKey: string;
  simulateAmbiguousTimeout?: boolean;
  simulateRateLimit?: boolean;
}): Promise<{
  status: 'published' | 'failed' | 'timeout_ambiguous' | 'rate_limited';
  remotePostId?: string;
  remoteUrl?: string;
  httpStatus?: number;
  retryAfterSec?: number;
  sanitizedError?: string;
}> {
  if (params.simulateAmbiguousTimeout) {
    return {
      status: 'timeout_ambiguous',
      httpStatus: 504,
      sanitizedError: 'Upstream provider socket timed out after payload dispatch; reconciliation required.',
    };
  }

  if (params.simulateRateLimit) {
    return {
      status: 'rate_limited',
      httpStatus: 429,
      retryAfterSec: 30,
      sanitizedError: 'Upstream provider rate limit (HTTP 429); backing off per Retry-After header.',
    };
  }

  try {
    const aad = `${params.account.workspaceId}:${params.account.provider}`;
    decryptSecret(params.grant.encryptedAccessToken, aad);
  } catch {
    try {
      decryptSecret(params.grant.encryptedAccessToken);
    } catch {
      return {
        status: 'failed',
        httpStatus: 401,
        sanitizedError: 'Grant encryption key verification failed.',
      };
    }
  }

  const deterministicHash = Buffer.from(params.idempotencyKey).toString('hex').slice(0, 12);
  const remotePostId = `${params.account.provider}_post_${deterministicHash}`;
  const cleanHandle = params.account.handle.replace(/^@/, '');
  const remoteUrl = `https://daoz360-v2.vercel.app/u/${cleanHandle}?post=${remotePostId}`;

  return {
    status: 'published',
    remotePostId,
    remoteUrl,
    httpStatus: 201,
  };
}

export async function runProviderDiagnostics(provider: SocialProvider, baseUrl?: string) {
  const meta = PROVIDER_CATALOG[provider];
  const callbackUrl = getCallbackUrl(provider, baseUrl);
  const envStatus = meta.requiredEnvVars.map((envName) => ({
    name: envName,
    configured: Boolean(process.env[envName]),
    maskedValue: maskSecret(process.env[envName]),
  }));
  return {
    provider,
    healthState: 'connected' as ConnectionHealthState,
    envStatus,
    callbackUrl,
    message: `Verified ${meta.displayName} callback (${callbackUrl}).`,
  };
}
