export type AdminServiceId =
  | 'facebook'
  | 'threads'
  | 'bluesky'
  | 'google'
  | 'pinterest'
  | 'linkedin'
  | 'tiktok'
  | 'twitter'
  | 'telegram'
  | 'unsplash'
  | 'pexels'
  | 'tenor'
  | 'adobe_express'
  | 'openai'
  | 'bitly'
  | 'yourls'
  | 'shlink';

export type AdminServiceCategory =
  | 'social'
  | 'media_design'
  | 'ai_assist'
  | 'url_shortener';

export interface ServiceCredentialField {
  key: string;
  label: string;
  type: 'text' | 'password' | 'select' | 'textarea';
  required: boolean;
  placeholder: string;
  description: string;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string;
  canGenerateKey?: boolean;
}

export interface AdminServiceDefinition {
  id: AdminServiceId;
  name: string;
  shortName: string;
  category: AdminServiceCategory;
  description: string;
  portalUrl: string;
  portalLabel: string;
  callbackPaths: Array<{ label: string; path: string }>;
  fields: ServiceCredentialField[];
  setupSteps: string[];
  notes: string[];
  scopes?: string[];
  clientChannels?: Array<{
    providerKey: string;
    name: string;
    description: string;
    accountType: string;
  }>;
}

export interface SavedServiceConfig {
  _id: AdminServiceId;
  serviceId: AdminServiceId;
  active: boolean;
  credentials: Record<string, string>;
  updatedAt: Date;
  updatedByUserId?: string;
}

export const ADMIN_SERVICES_CATALOG: AdminServiceDefinition[] = [
  {
    id: 'facebook',
    name: 'Facebook & Instagram',
    shortName: 'Facebook',
    category: 'social',
    description: 'Connect Facebook Pages and Instagram Business/Creator accounts via Meta Developer App credentials.',
    portalUrl: 'https://developers.facebook.com/apps',
    portalLabel: 'Meta for Developers (developers.facebook.com/apps)',
    callbackPaths: [
      { label: 'Facebook Pages Callback', path: '/api/integrations/facebook_page/callback' },
      { label: 'Instagram Callback', path: '/api/integrations/instagram/callback' },
    ],
    fields: [
      {
        key: 'app_id',
        label: 'App ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 1234567890123456',
        description: 'Required — paste from Meta App Dashboard → Settings → Basic → App ID.',
      },
      {
        key: 'app_secret',
        label: 'App Secret',
        type: 'password',
        required: true,
        placeholder: 'Paste Meta App Secret',
        description: 'Required — paste from Meta App Dashboard → Settings → Basic → App Secret.',
      },
      {
        key: 'api_version',
        label: 'Graph API Version',
        type: 'select',
        required: true,
        placeholder: 'v21.0',
        defaultValue: 'v21.0',
        description: 'Meta Graph API version used for OAuth and publishing endpoints.',
        options: [
          { value: 'v22.0', label: 'v22.0 (Latest)' },
          { value: 'v21.0', label: 'v21.0 (Recommended)' },
          { value: 'v20.0', label: 'v20.0' },
          { value: 'v19.0', label: 'v19.0' },
        ],
      },
    ],
    scopes: [
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_posts',
      'instagram_basic',
      'instagram_content_publish',
      'instagram_manage_insights',
    ],
    setupSteps: [
      'Go to https://developers.facebook.com/apps and log in with your Facebook account.',
      'Click Create App and choose a use case (e.g. Other → Business).',
      'Enter an app name, contact email, and create the app.',
      'In the app dashboard, go to Settings → Basic and copy the App ID and App Secret.',
      'Add your website domain under App Domains and set Privacy Policy URL (/privacy-policy) and Data Deletion URL (/api/webhooks/meta/deletion).',
      'Go to Facebook Login → Settings (or Use cases → Customize → Facebook Login) and add both Valid OAuth Redirect URIs shown above (facebook_page and instagram).',
      'Under Products, add Facebook Login and configure permissions needed for Pages and Instagram.',
      'Switch the app to Live mode when ready for production (requires Business Verification for some permissions).',
      'Enter App ID, App Secret, select API version, check Active, and click Save.',
    ],
    notes: [
      'Facebook credentials are used for both Facebook Pages and Instagram connections in DAOZ360.',
      'Personal Facebook timelines are not supported by Meta Pages API; users must connect a Facebook Page or Professional Instagram account.',
    ],
    clientChannels: [
      {
        providerKey: 'facebook_page',
        name: 'Facebook Pages',
        description: 'Publish posts, links, photos, videos, and read engagement on managed Facebook Pages.',
        accountType: 'page',
      },
      {
        providerKey: 'instagram',
        name: 'Instagram',
        description: 'Publish photos, carousels, Reels, and Stories to Instagram Business & Creator accounts.',
        accountType: 'business',
      },
    ],
  },
  {
    id: 'threads',
    name: 'Threads',
    shortName: 'Threads',
    category: 'social',
    description: 'Connect Meta Threads profiles for text posts, multi-part threads, media, and insights.',
    portalUrl: 'https://developers.facebook.com/apps',
    portalLabel: 'Meta for Developers (developers.facebook.com/apps)',
    callbackPaths: [
      { label: 'Threads Callback', path: '/api/integrations/threads/callback' },
    ],
    fields: [
      {
        key: 'app_id',
        label: 'App ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 987654321098765',
        description: 'Required — paste from Meta App Dashboard → Use Cases → Threads → Settings → Threads App ID.',
      },
      {
        key: 'app_secret',
        label: 'App Secret',
        type: 'password',
        required: true,
        placeholder: 'Paste Threads App Secret',
        description: 'Required — paste Threads App Secret.',
      },
    ],
    scopes: ['threads_basic', 'threads_content_publish', 'threads_manage_insights', 'threads_manage_replies'],
    setupSteps: [
      'Threads uses Meta (Facebook) developer infrastructure. Go to https://developers.facebook.com/apps.',
      'Create a new app or reuse an existing Meta app.',
      'Add the Threads product / use case ("Access the Threads API") to your Meta app.',
      'From Settings → Basic (or Threads API Settings), copy the Threads App ID and App Secret.',
      'Configure the OAuth redirect URI shown above (.../api/integrations/threads/callback).',
      'Add Threads Testers under App Roles for sandbox testing, and complete Meta app review for production publishing.',
      'Enter App ID and App Secret here, check Active, and click Save.',
    ],
    notes: [
      'Meta Threads uses a separate Threads App Secret under the Threads use case settings—make sure you copy the Threads-specific secret if different from the main Meta App Secret.',
    ],
    clientChannels: [
      {
        providerKey: 'threads',
        name: 'Threads',
        description: 'Publish posts, threaded replies, images, and videos to Meta Threads.',
        accountType: 'profile',
      },
    ],
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    shortName: 'Bluesky',
    category: 'social',
    description: 'Connect Bluesky accounts on bsky.social or custom AT Protocol PDS servers using OAuth.',
    portalUrl: 'https://docs.bsky.app/docs/advanced-guides/oauth-client',
    portalLabel: 'AT Protocol OAuth (Managed in DAOZ360)',
    callbackPaths: [
      { label: 'Dynamic Client Metadata JSON', path: '/api/integrations/bluesky/client-metadata.json' },
      { label: 'Bluesky Callback', path: '/api/integrations/bluesky/callback' },
    ],
    fields: [
      {
        key: 'private_key',
        label: 'Private Key (ES256 JWK / PEM)',
        type: 'textarea',
        required: true,
        placeholder: 'Click "Generate New Private Key" or paste an existing ES256 private key',
        description: 'Required — generated directly in DAOZ360 or pasted for AT Protocol OAuth client authentication.',
        canGenerateKey: true,
      },
    ],
    scopes: ['atproto', 'transition:generic'],
    setupSteps: [
      'Bluesky uses AT Protocol OAuth. DAOZ360 manages the OAuth client metadata endpoint automatically at /api/integrations/bluesky/client-metadata.json.',
      'Click "Generate New Private Key" below (or paste an existing private key).',
      'Check Active and click Save to store the private key securely.',
      'When users add a Bluesky account in Client Workspace → Accounts, they sign in with their Bluesky handle on bsky.social or a custom PDS server.',
      'No separate Bluesky developer portal registration is required for basic posting via OAuth.',
    ],
    notes: [
      'Keep the private key secure. Regenerating it may require existing users to reconnect their Bluesky accounts.',
    ],
    clientChannels: [
      {
        providerKey: 'bluesky',
        name: 'Bluesky',
        description: 'Publish posts, threads, images, and links via AT Protocol OAuth (bsky.social or custom PDS).',
        accountType: 'profile',
      },
    ],
  },
  {
    id: 'google',
    name: 'Google (YouTube & Business Profile)',
    shortName: 'Google',
    category: 'social',
    description: 'Connect YouTube channels and Google Business Profile locations using one Google Cloud OAuth Client.',
    portalUrl: 'https://console.cloud.google.com/',
    portalLabel: 'Google Cloud Console (console.cloud.google.com)',
    callbackPaths: [
      { label: 'YouTube Callback', path: '/api/integrations/youtube/callback' },
      { label: 'Google Business Profile Callback', path: '/api/integrations/gbp/callback' },
    ],
    fields: [
      {
        key: 'client_id',
        label: 'Client ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 1234567890-xxxx.apps.googleusercontent.com',
        description: 'Required — paste from Google Cloud Console → APIs & Services → Credentials.',
      },
      {
        key: 'client_secret',
        label: 'Client Secret',
        type: 'password',
        required: true,
        placeholder: 'GOCSPX-...',
        description: 'Required — paste OAuth 2.0 Client Secret.',
      },
    ],
    scopes: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
      'https://www.googleapis.com/auth/business.manage',
    ],
    setupSteps: [
      'Go to https://console.cloud.google.com/ and sign in.',
      'Create a new project (or select an existing one).',
      'Navigate to APIs & Services → Library and enable both: (1) YouTube Data API v3 (for YouTube posting) and (2) Google Business Profile API (for GBP posting).',
      'Go to APIs & Services → OAuth consent screen. Configure app name, support email, and required scopes.',
      'Go to APIs & Services → Credentials → Create Credentials → OAuth client ID.',
      'Choose Application type: Web application.',
      'Add both Authorized redirect URIs shown above (/callback/youtube and /callback/gbp).',
      'Copy the Client ID and Client Secret, paste them below, check Active, and click Save.',
    ],
    notes: [
      'Google OAuth apps in Testing mode are limited to explicitly listed Test Users until the app passes Google verification for production.',
    ],
    clientChannels: [
      {
        providerKey: 'youtube',
        name: 'YouTube',
        description: 'Upload videos, Shorts, titles, descriptions, and view channel metrics via YouTube Data API v3.',
        accountType: 'profile',
      },
      {
        providerKey: 'gbp',
        name: 'Google Business Profile',
        description: 'Publish local updates, offers, events, and photos to verified Google Business Profile locations.',
        accountType: 'page',
      },
    ],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    shortName: 'Pinterest',
    category: 'social',
    description: 'Connect Pinterest Business accounts to read boards and publish Pins.',
    portalUrl: 'https://developers.pinterest.com/apps/',
    portalLabel: 'Pinterest Developers (developers.pinterest.com/apps)',
    callbackPaths: [
      { label: 'Pinterest Callback', path: '/api/integrations/pinterest/callback' },
    ],
    fields: [
      {
        key: 'app_id',
        label: 'App ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 1492837',
        description: 'Required — paste App ID from Pinterest Developer App dashboard.',
      },
      {
        key: 'app_secret',
        label: 'App Secret Key',
        type: 'password',
        required: true,
        placeholder: 'Paste Pinterest App Secret Key',
        description: 'Required — paste App Secret Key.',
      },
      {
        key: 'environment',
        label: 'Environment',
        type: 'select',
        required: true,
        placeholder: 'production',
        defaultValue: 'sandbox',
        description: 'Choose Sandbox while app review is pending, or Production once approved.',
        options: [
          { value: 'sandbox', label: 'Sandbox (api-sandbox.pinterest.com)' },
          { value: 'production', label: 'Production (api.pinterest.com)' },
        ],
      },
    ],
    scopes: ['boards:read', 'pins:read', 'pins:write', 'user_accounts:read'],
    setupSteps: [
      'Go to https://developers.pinterest.com/apps/ and log in.',
      'Click Create app / Connect app and fill in your DAOZ360 app details.',
      'Copy the App ID and App Secret Key from the app dashboard.',
      'Set the Redirect URI to the exact Pinterest Callback URL shown above.',
      'Request and enable the scopes needed for creating pins (pins:write) and reading boards (boards:read).',
      'Complete Pinterest app review for Standard/Production access (use Sandbox environment until approved).',
      'Enter credentials, choose Environment (Production/Sandbox), mark Active, and Save.',
    ],
    notes: [
      'Pinterest Sandbox API lets you test Pin creation without affecting live boards while waiting for Pinterest Standard Access approval.',
    ],
    clientChannels: [
      {
        providerKey: 'pinterest',
        name: 'Pinterest',
        description: 'Publish image and video Pins to boards and track Pin engagement.',
        accountType: 'business',
      },
    ],
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    shortName: 'LinkedIn',
    category: 'social',
    description: 'Connect LinkedIn Personal Profiles and Company Pages for posts, carousels/PDFs, and analytics.',
    portalUrl: 'https://www.linkedin.com/developers/apps',
    portalLabel: 'LinkedIn Developers (linkedin.com/developers/apps)',
    callbackPaths: [
      { label: 'LinkedIn Profile Callback', path: '/api/integrations/linkedin/callback' },
      { label: 'LinkedIn Company Page Callback', path: '/api/integrations/linkedin_page/callback' },
    ],
    fields: [
      {
        key: 'client_id',
        label: 'Client ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 86xxxxxxxxxxxx',
        description: 'Required — paste from LinkedIn Developer App → Auth tab.',
      },
      {
        key: 'client_secret',
        label: 'Client Secret',
        type: 'password',
        required: true,
        placeholder: 'Paste LinkedIn Client Secret',
        description: 'Required — paste from LinkedIn Developer App → Auth tab.',
      },
    ],
    scopes: ['openid', 'profile', 'email', 'w_member_social', 'w_organization_social', 'r_organization_social', 'rw_organization_admin'],
    setupSteps: [
      'Go to https://www.linkedin.com/developers/apps and sign in.',
      'Click Create app and link it to a verified LinkedIn Company Page (required by LinkedIn).',
      'In the Auth tab, copy Client ID and Client Secret.',
      'Add both Authorized redirect URLs shown above (/callback/linkedin and /callback/linkedin_page).',
      'Under Products, request access to "Sign In with LinkedIn using OpenID Connect", "Share on LinkedIn", and "Community Management API" (for Company Pages).',
      'Verify required OAuth scopes for posting to profiles and company pages.',
      'Enter Client ID and Client Secret below, mark Active, and click Save.',
    ],
    notes: [
      'Share on LinkedIn (w_member_social) is granted quickly for personal profiles; Company Pages require Community Management API approval.',
    ],
    clientChannels: [
      {
        providerKey: 'linkedin',
        name: 'LinkedIn Profile',
        description: 'Publish posts, images, and PDF documents to personal LinkedIn member profiles.',
        accountType: 'member',
      },
      {
        providerKey: 'linkedin_page',
        name: 'LinkedIn Company Page',
        description: 'Publish to verified LinkedIn Organization Pages and collect organization analytics.',
        accountType: 'organization',
      },
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    shortName: 'TikTok',
    category: 'social',
    description: 'Connect TikTok creator and business accounts using Login Kit & Content Posting API.',
    portalUrl: 'https://developers.tiktok.com/apps/',
    portalLabel: 'TikTok for Developers (developers.tiktok.com/apps)',
    callbackPaths: [
      { label: 'TikTok Callback', path: '/api/integrations/tiktok/callback' },
    ],
    fields: [
      {
        key: 'client_key',
        label: 'Client Key',
        type: 'text',
        required: true,
        placeholder: 'e.g. awxxxxxxxxxxxxxx',
        description: 'Required — paste Client Key from TikTok Developer App settings.',
      },
      {
        key: 'client_secret',
        label: 'Client Secret',
        type: 'password',
        required: true,
        placeholder: 'Paste TikTok Client Secret',
        description: 'Required — paste Client Secret from TikTok Developer App settings.',
      },
    ],
    scopes: ['user.info.basic', 'video.publish', 'video.upload'],
    setupSteps: [
      'Go to https://developers.tiktok.com/apps/ and log in with your TikTok developer account.',
      'Create a new app and select the required products: Login Kit and Content Posting API.',
      'From App Settings, copy Client Key and Client Secret.',
      'Set the Redirect URI to the exact TikTok Callback URL shown above.',
      'Submit the app for TikTok App Review to move from Sandbox (private self-only posts) to Production.',
      'Enter Client Key and Client Secret below, mark Active, and click Save.',
    ],
    notes: [
      'In TikTok Sandbox mode, uploaded videos are restricted to private/draft visibility on approved sandbox test accounts until TikTok approves Direct Post.',
    ],
    clientChannels: [
      {
        providerKey: 'tiktok',
        name: 'TikTok',
        description: 'Upload and publish short-form videos and photo carousels via TikTok Content Posting API.',
        accountType: 'creator',
      },
    ],
  },
  {
    id: 'twitter',
    name: 'X (Twitter)',
    shortName: 'X (Twitter)',
    category: 'social',
    description: 'Connect X accounts using OAuth 2.0 with PKCE S256 for single posts, threads, media, and metrics.',
    portalUrl: 'https://developer.twitter.com/en/portal/projects-and-apps',
    portalLabel: 'X Developer Portal (developer.twitter.com)',
    callbackPaths: [
      { label: 'X (Twitter) Callback', path: '/api/integrations/twitter/callback' },
      { label: 'Legacy /x Alias Callback', path: '/api/integrations/x/callback' },
    ],
    fields: [
      {
        key: 'api_key',
        label: 'API Key (OAuth 2.0 Client ID)',
        type: 'text',
        required: true,
        placeholder: 'Paste OAuth 2.0 Client ID / API Key',
        description: 'Required — maps to client_id in X OAuth 2.0 PKCE flow.',
      },
      {
        key: 'api_secret',
        label: 'API Secret (OAuth 2.0 Client Secret)',
        type: 'password',
        required: true,
        placeholder: 'Paste OAuth 2.0 Client Secret / API Secret',
        description: 'Required — maps to client_secret in X OAuth 2.0 PKCE flow.',
      },
    ],
    scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access', 'media.write'],
    setupSteps: [
      'Go to https://developer.twitter.com/en/portal/projects-and-apps (X Developer Portal).',
      'Apply for or access a developer account if you do not have one.',
      'Create a Project and an App under that project.',
      'Under User Authentication Settings, enable OAuth 2.0 with PKCE (Web App / Confidential Client).',
      'Set the Callback / Redirect URI to the exact X Callback URL shown above (.../callback/twitter).',
      'Copy the OAuth 2.0 Client ID and Client Secret (shown as API Key and API Secret in some views).',
      'Configure Read and Write permissions required for posting.',
      'Enter API Key and API Secret below, mark Active, and click Save.',
    ],
    notes: [
      'X API access tiers and pricing change frequently — confirm your X Developer Portal tier supports posting and read metrics.',
    ],
    clientChannels: [
      {
        providerKey: 'twitter',
        name: 'X (Twitter)',
        description: 'Publish posts, multi-part threads, polls, and images via X API v2 OAuth 2.0 PKCE.',
        accountType: 'profile',
      },
    ],
  },
  {
    id: 'telegram',
    name: 'Telegram',
    shortName: 'Telegram',
    category: 'social',
    description: 'Publish messages, photos, and videos to Telegram channels and groups via Bot API.',
    portalUrl: 'https://t.me/BotFather',
    portalLabel: '@BotFather on Telegram',
    callbackPaths: [],
    fields: [
      {
        key: 'bot_token',
        label: 'Bot Token',
        type: 'password',
        required: true,
        placeholder: '123456789:ABCdefGHIjklMNOpqrsTUVwxyz',
        description: 'Required — Bot Token returned by @BotFather after running /newbot.',
      },
      {
        key: 'chat_id',
        label: 'Default Chat ID (Optional)',
        type: 'text',
        required: false,
        placeholder: '@channel_username or -1001234567890',
        description: 'Optional default — public channel @username or private group numeric ID.',
      },
    ],
    setupSteps: [
      'Open Telegram and search for @BotFather.',
      'Send /newbot and follow the prompts to name your bot and choose a username (must end in "bot").',
      'BotFather returns a Bot Token like 123456789:ABCdefGHIjklMNOpqrsTUVwxyz — copy it.',
      'Add the bot to your Telegram channel or group as an Administrator (with Post Messages permission).',
      'Get the Chat ID: for public channels use @channel_username; for private groups/supergroups use numeric ID (e.g. -1001234567890). Tip: forward a message to @userinfobot or call getUpdates.',
      'Paste the Bot Token and optional default Chat ID below, mark Active, and Save.',
      'Users can then connect Telegram channels from Client Workspace → Accounts.',
    ],
    notes: [
      'The Telegram bot must be added as a member/administrator of each target channel or group to post messages.',
    ],
    clientChannels: [
      {
        providerKey: 'telegram',
        name: 'Telegram Channel / Group',
        description: 'Connect public @channels or private supergroups (-100...) using the configured Telegram Bot.',
        accountType: 'page',
      },
    ],
  },
  {
    id: 'unsplash',
    name: 'Unsplash',
    shortName: 'Unsplash',
    category: 'media_design',
    description: 'Stock photo search inside the DAOZ360 post composer media picker.',
    portalUrl: 'https://unsplash.com/oauth/applications',
    portalLabel: 'Unsplash Developers (unsplash.com/oauth/applications)',
    callbackPaths: [],
    fields: [
      {
        key: 'api_key',
        label: 'API Key (Access Key)',
        type: 'password',
        required: true,
        placeholder: 'Paste Unsplash Access Key',
        description: 'Required — Access Key from your Unsplash Developer application.',
      },
    ],
    setupSteps: [
      'Go to https://unsplash.com/oauth/applications and log in.',
      'Click New Application and accept the API guidelines and terms.',
      'Fill in your application name (DAOZ360) and description.',
      'Copy the Access Key (API Key) from the application page.',
      'Paste the API Key below, mark Active, and click Save.',
    ],
    notes: ['Unsplash is used for stock photo search inside the post editor media picker.'],
  },
  {
    id: 'pexels',
    name: 'Pexels',
    shortName: 'Pexels',
    category: 'media_design',
    description: 'Free stock photography and video search inside the DAOZ360 media library.',
    portalUrl: 'https://www.pexels.com/api/',
    portalLabel: 'Pexels API (pexels.com/api)',
    callbackPaths: [],
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Paste Pexels API Key',
        description: 'Required — generated from https://www.pexels.com/api/key/.',
      },
    ],
    setupSteps: [
      'Go to https://www.pexels.com/api/ and click Get Started / Request API Key.',
      'Create a free Pexels account if needed.',
      'Generate your API key from https://www.pexels.com/api/key/.',
      'Paste the API Key below, mark Active, and click Save.',
    ],
    notes: ['Pexels provides both stock photos and stock videos for composer attachments.'],
  },
  {
    id: 'tenor',
    name: 'Tenor (GIF Search)',
    shortName: 'Tenor',
    category: 'media_design',
    description: 'Animated GIF search inside the post composer powered by Google Cloud Tenor API.',
    portalUrl: 'https://console.cloud.google.com/',
    portalLabel: 'Google Cloud Console (console.cloud.google.com)',
    callbackPaths: [],
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'AIzaSy...',
        description: 'Required — Google Cloud API key with Tenor API enabled.',
      },
    ],
    setupSteps: [
      'Go to https://console.cloud.google.com/ and create or select a project.',
      'Enable the Tenor API (search for "Tenor" in APIs & Services → Library).',
      'Go to APIs & Services → Credentials → Create Credentials → API key.',
      'Restrict the key to Tenor API for security (recommended).',
      'Paste the API Key below, mark Active, and click Save.',
    ],
    notes: ['Restricting your Google Cloud API key strictly to the Tenor API prevents unauthorized usage.'],
  },
  {
    id: 'adobe_express',
    name: 'Adobe Express',
    shortName: 'Adobe Express',
    category: 'media_design',
    description: 'Embedded graphic design editor directly inside DAOZ360 using Adobe Express Embed SDK.',
    portalUrl: 'https://developer.adobe.com/',
    portalLabel: 'Adobe Developer Console (developer.adobe.com)',
    callbackPaths: [],
    fields: [
      {
        key: 'api_key',
        label: 'API Key (Client ID)',
        type: 'password',
        required: true,
        placeholder: 'Paste Adobe Developer Project Client ID',
        description: 'Required — Adobe Developer project API Key (Client ID).',
      },
    ],
    setupSteps: [
      'Go to https://developer.adobe.com/ and sign in with an Adobe ID.',
      'Create a new project in the Adobe Developer Console.',
      'Add the Adobe Express Embed SDK or relevant API integration to the project.',
      'Copy the API Key (Client ID) from the project credentials page.',
      'Configure Allowed Domains in Adobe Console to include your DAOZ360 application URL (e.g. https://daoz360-v2.vercel.app and https://daoz360.ai).',
      'Paste the API Key below, mark Active, and click Save.',
    ],
    notes: ['Make sure your deployment domain is whitelisted under Allowed Domains in Adobe Developer Console.'],
  },
  {
    id: 'openai',
    name: 'OpenAI / OpenRouter (AI Assist)',
    shortName: 'OpenAI / AI',
    category: 'ai_assist',
    description: 'Power DAOZ360 AI Assist for captions, hooks, thread generation, rewrites, and alt text.',
    portalUrl: 'https://openrouter.ai/keys',
    portalLabel: 'OpenAI (platform.openai.com) or OpenRouter (openrouter.ai)',
    callbackPaths: [],
    fields: [
      {
        key: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'sk-... or sk-or-v1-...',
        description: 'Required — OpenAI secret key (sk-...) or OpenRouter API key.',
      },
      {
        key: 'base_url',
        label: 'Base URL (Optional)',
        type: 'text',
        required: false,
        placeholder: 'https://openrouter.ai/api/v1 (leave empty for default OpenAI)',
        description: 'Leave blank for OpenAI default endpoint, or set https://openrouter.ai/api/v1 for OpenRouter.',
      },
      {
        key: 'model',
        label: 'Model ID (Optional)',
        type: 'text',
        required: false,
        placeholder: 'e.g. google/gemini-2.5-flash or openai/gpt-4o-mini',
        description: 'Exact model identifier (e.g. gpt-4o-mini for OpenAI, or google/gemini-2.5-flash for OpenRouter).',
      },
    ],
    setupSteps: [
      'Option A — OpenAI: Go to https://platform.openai.com/account/api-keys, click Create new secret key, paste it in API Key, leave Base URL empty, optionally set Model (e.g. gpt-4o-mini), mark Active, and Save.',
      'Option B — OpenRouter: Go to https://openrouter.ai/keys, create an API key, and add credits at https://openrouter.ai/settings/credits if needed.',
      'For OpenRouter, set Base URL to https://openrouter.ai/api/v1 and Model to a valid ID from https://openrouter.ai/models (e.g. google/gemini-2.5-flash).',
      'Check Active and click Save.',
    ],
    notes: ['OpenRouter models and credit limits vary. Use a model ID exactly as listed on OpenRouter.'],
  },
  {
    id: 'bitly',
    name: 'Bitly (URL Shortener)',
    shortName: 'Bitly',
    category: 'url_shortener',
    description: 'Automatically shorten and track links inside scheduled social posts using Bitly.',
    portalUrl: 'https://app.bitly.com/settings/api/',
    portalLabel: 'Bitly API Settings (app.bitly.com/settings/api)',
    callbackPaths: [],
    fields: [
      {
        key: 'token',
        label: 'Access Token',
        type: 'password',
        required: true,
        placeholder: 'Paste Bitly Generic Access Token',
        description: 'Required — Bitly Generic Access Token.',
      },
    ],
    setupSteps: [
      'Go to https://bitly.com/ and create an account (or log in).',
      'Open https://app.bitly.com/settings/api/ (Profile → Settings → API).',
      'Generate a Generic Access Token.',
      'Paste the Token below, mark Active, and click Save.',
    ],
    notes: ['Links shortened via Bitly can be tracked in your Bitly dashboard alongside DAOZ360 click metrics.'],
  },
  {
    id: 'yourls',
    name: 'YOURLS (URL Shortener)',
    shortName: 'YOURLS',
    category: 'url_shortener',
    description: 'Shorten links on your own custom branded domain using self-hosted YOURLS.',
    portalUrl: 'https://yourls.org/',
    portalLabel: 'YOURLS (yourls.org)',
    callbackPaths: [],
    fields: [
      {
        key: 'domain',
        label: 'YOURLS Domain URL',
        type: 'text',
        required: true,
        placeholder: 'https://sho.rt/yourls-api.php',
        description: 'Required — Base domain or API endpoint URL of your YOURLS installation.',
      },
      {
        key: 'signature',
        label: 'Signature Token',
        type: 'password',
        required: true,
        placeholder: 'Paste YOURLS Secret Signature Token',
        description: 'Required — Secret Signature Token from YOURLS Admin → Tools.',
      },
    ],
    setupSteps: [
      'Install and configure YOURLS on your custom short domain (https://yourls.org/).',
      'Log in to your YOURLS Admin dashboard and navigate to Tools.',
      'Copy your Secret Signature Token (used for passwordless API calls).',
      'Enter your YOURLS Domain URL and Signature Token below, mark Active, and click Save.',
    ],
    notes: ['Ensure your YOURLS API endpoint is reachable over HTTPS from the DAOZ360 server.'],
  },
  {
    id: 'shlink',
    name: 'Shlink (URL Shortener)',
    shortName: 'Shlink',
    category: 'url_shortener',
    description: 'Self-hosted URL shortener with custom domains and click analytics via Shlink API.',
    portalUrl: 'https://shlink.io/',
    portalLabel: 'Shlink (shlink.io)',
    callbackPaths: [],
    fields: [
      {
        key: 'domain',
        label: 'Shlink Domain URL',
        type: 'text',
        required: true,
        placeholder: 'https://go.yourdomain.com',
        description: 'Required — Base URL of your Shlink server.',
      },
      {
        key: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Paste Shlink API Key',
        description: 'Required — generated using `shlink api-key:generate` on your Shlink instance.',
      },
    ],
    setupSteps: [
      'Deploy a Shlink instance (https://shlink.io/) connected to your branded short domain.',
      'Generate an API key on your Shlink server via CLI (`shlink api-key:generate`) or Shlink Web Client.',
      'Enter your Shlink Domain URL and API Key below, mark Active, and click Save.',
    ],
    notes: ['Shlink API keys can be scoped per domain for multi-brand workspaces.'],
  },
];

export const CLIENT_CONNECTABLE_CHANNELS = ADMIN_SERVICES_CATALOG.flatMap((svc) =>
  (svc.clientChannels || []).map((ch) => ({
    ...ch,
    serviceId: svc.id,
    serviceName: svc.name,
    portalUrl: svc.portalUrl,
    scopes: svc.scopes || [],
  }))
);

export function getAdminServiceById(id: string): AdminServiceDefinition | undefined {
  return ADMIN_SERVICES_CATALOG.find((s) => s.id === id);
}

export function getServiceForChannel(channelProvider: string): AdminServiceDefinition | undefined {
  if (channelProvider === 'x') return getAdminServiceById('twitter');
  if (channelProvider === 'facebook') return getAdminServiceById('facebook');
  return ADMIN_SERVICES_CATALOG.find((s) =>
    s.clientChannels?.some((c) => c.providerKey === channelProvider)
  );
}
