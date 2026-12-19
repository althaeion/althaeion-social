// ALTHAEION (19/12) — page « Services », portee de Mixpost (github.com/inovector/mixpost, AGPL-3.0 :
// ServicesController.php + Services/*). Dans Mixpost, les cles des applications de chaque reseau (X, Facebook,
// LinkedIn…) se saisissent DANS l interface et sont gardees chiffrees en base ; Postiz ne les lit que dans les
// variables d environnement. Ici : les cles saisies sont gardees chiffrees (table ServiceSetting) et posees dans
// process.env de CHAQUE processus (backend et orchestrateur), au demarrage puis toutes les 30 s ; une cle saisie
// passe AVANT celle de la configuration, et l effacer rend la valeur d origine.
import { PrismaClient } from '@prisma/client';
import { AuthService } from '@gitroom/helpers/auth/auth.service';

export type ChampService = { env: string; label: string; secret: boolean; optional?: boolean };
export type Service = { id: string; name: string; docs: string; fields: ChampService[] };

const c = (env: string, label: string, secret = true, optional = false): ChampService => ({ env, label, secret, optional });

// Le catalogue : uniquement des variables que les fournisseurs de Postiz LISENT vraiment (process.env.*).
export const SERVICES: Service[] = [
  { id: 'x', name: 'X', docs: 'https://developer.x.com/en/portal/dashboard', fields: [c('X_API_KEY', 'API key', false), c('X_API_SECRET', 'API key secret')] },
  { id: 'facebook', name: 'Facebook', docs: 'https://developers.facebook.com/apps', fields: [c('FACEBOOK_APP_ID', 'App ID', false), c('FACEBOOK_APP_SECRET', 'App secret')] },
  { id: 'instagram', name: 'Instagram', docs: 'https://developers.facebook.com/apps', fields: [c('INSTAGRAM_APP_ID', 'App ID', false), c('INSTAGRAM_APP_SECRET', 'App secret')] },
  { id: 'threads', name: 'Threads', docs: 'https://developers.facebook.com/apps', fields: [c('THREADS_APP_ID', 'App ID', false), c('THREADS_APP_SECRET', 'App secret')] },
  { id: 'linkedin', name: 'LinkedIn', docs: 'https://www.linkedin.com/developers/apps', fields: [c('LINKEDIN_CLIENT_ID', 'Client ID', false), c('LINKEDIN_CLIENT_SECRET', 'Client secret')] },
  { id: 'youtube', name: 'YouTube', docs: 'https://console.cloud.google.com/apis/credentials', fields: [c('YOUTUBE_CLIENT_ID', 'Client ID', false), c('YOUTUBE_CLIENT_SECRET', 'Client secret')] },
  { id: 'gmb', name: 'Google Business Profile', docs: 'https://console.cloud.google.com/apis/credentials', fields: [c('GOOGLE_GMB_CLIENT_ID', 'Client ID', false), c('GOOGLE_GMB_CLIENT_SECRET', 'Client secret')] },
  { id: 'tiktok', name: 'TikTok', docs: 'https://developers.tiktok.com/apps', fields: [c('TIKTOK_CLIENT_ID', 'Client key', false), c('TIKTOK_CLIENT_SECRET', 'Client secret')] },
  { id: 'pinterest', name: 'Pinterest', docs: 'https://developers.pinterest.com/apps', fields: [c('PINTEREST_CLIENT_ID', 'App ID', false), c('PINTEREST_CLIENT_SECRET', 'App secret')] },
  { id: 'reddit', name: 'Reddit', docs: 'https://www.reddit.com/prefs/apps', fields: [c('REDDIT_CLIENT_ID', 'Client ID', false), c('REDDIT_CLIENT_SECRET', 'Client secret')] },
  { id: 'mastodon', name: 'Mastodon (default server)', docs: 'https://docs.joinmastodon.org/client/token/', fields: [c('MASTODON_URL', 'Server address', false), c('MASTODON_CLIENT_ID', 'Client key', false), c('MASTODON_CLIENT_SECRET', 'Client secret')] },
  { id: 'discord', name: 'Discord', docs: 'https://discord.com/developers/applications', fields: [c('DISCORD_CLIENT_ID', 'Client ID', false), c('DISCORD_CLIENT_SECRET', 'Client secret'), c('DISCORD_BOT_TOKEN_ID', 'Bot token')] },
  { id: 'slack', name: 'Slack', docs: 'https://api.slack.com/apps', fields: [c('SLACK_ID', 'Client ID', false), c('SLACK_SECRET', 'Client secret')] },
  { id: 'telegram', name: 'Telegram', docs: 'https://core.telegram.org/bots#how-do-i-create-a-bot', fields: [c('TELEGRAM_TOKEN', 'Bot token'), c('TELEGRAM_BOT_NAME', 'Bot username (optional, read from the token)', false, true)] },
  { id: 'twitch', name: 'Twitch', docs: 'https://dev.twitch.tv/console/apps', fields: [c('TWITCH_CLIENT_ID', 'Client ID', false), c('TWITCH_CLIENT_SECRET', 'Client secret')] },
  { id: 'kick', name: 'Kick', docs: 'https://kick.com/settings/developer', fields: [c('KICK_CLIENT_ID', 'Client ID', false), c('KICK_SECRET', 'Client secret')] },
  { id: 'tumblr', name: 'Tumblr', docs: 'https://www.tumblr.com/oauth/apps', fields: [c('TUMBLR_CLIENT_ID', 'Consumer key', false), c('TUMBLR_CLIENT_SECRET', 'Consumer secret')] },
  { id: 'dribbble', name: 'Dribbble', docs: 'https://dribbble.com/account/applications', fields: [c('DRIBBBLE_CLIENT_ID', 'Client ID', false), c('DRIBBBLE_CLIENT_SECRET', 'Client secret')] },
  { id: 'warpcast', name: 'Farcaster (Neynar)', docs: 'https://dev.neynar.com', fields: [c('NEYNAR_CLIENT_ID', 'Client ID', false), c('NEYNAR_SECRET_KEY', 'API key')] },
  { id: 'vk', name: 'VK', docs: 'https://id.vk.com/about/business/go', fields: [c('VK_ID', 'App ID', false)] },
  { id: 'whop', name: 'Whop', docs: 'https://whop.com/dashboard/developer', fields: [c('WHOP_CLIENT_ID', 'Client ID', false)] },
  { id: 'mewe', name: 'MeWe', docs: 'https://mewe.com', fields: [c('MEWE_APP_ID', 'App ID', false), c('MEWE_API_KEY', 'API key'), c('MEWE_HOST', 'Host', false)] },
  { id: 'unsplash', name: 'Unsplash (stock photos)', docs: 'https://unsplash.com/oauth/applications', fields: [c('UNSPLASH_ACCESS_KEY', 'Access key')] },
  { id: 'giphy', name: 'GIPHY (GIFs)', docs: 'https://developers.giphy.com/dashboard', fields: [c('GIPHY_API_KEY', 'API key')] },
];

export const CHAMPS_CONNUS = new Set(SERVICES.flatMap((s) => s.fields.map((f) => f.env)));

// Les valeurs de la configuration d origine, avant toute saisie (pour les rendre quand une saisie est effacee).
const ORIGINE: Record<string, string | undefined> = {};
for (const k of CHAMPS_CONNUS) ORIGINE[k] = process.env[k];
export const valeurOrigine = (k: string) => ORIGINE[k];

let prisma: PrismaClient | null = null;
const client = () => (prisma ||= new PrismaClient());

// Lit les saisies et les pose dans process.env ; rend { cle: true } pour celles qui viennent de la page.
export async function appliquerServices(): Promise<Record<string, boolean>> {
  const saisies: Record<string, boolean> = {};
  let lignes: { name: string; value: string }[] = [];
  try {
    lignes = await (client() as any).serviceSetting.findMany({ select: { name: true, value: true } });
  } catch {
    return saisies; // table pas encore creee (premier demarrage) : la configuration seule s applique
  }
  const presentes = new Set<string>();
  for (const { name, value } of lignes) {
    if (!CHAMPS_CONNUS.has(name)) continue;
    try {
      process.env[name] = AuthService.fixedDecryption(value);
      presentes.add(name);
      saisies[name] = true;
    } catch {
      /* valeur illisible (cle de chiffrement changee) : on garde la configuration */
    }
  }
  for (const k of CHAMPS_CONNUS) {
    if (!presentes.has(k)) {
      if (ORIGINE[k] === undefined) delete process.env[k];
      else process.env[k] = ORIGINE[k];
    }
  }
  return saisies;
}

let lance = false;
export function demarrerServices() {
  if (lance) return;
  lance = true;
  appliquerServices().catch(() => undefined);
  const t = setInterval(() => appliquerServices().catch(() => undefined), 30_000);
  (t as any).unref?.();
}
export const prismaServices = () => client();
