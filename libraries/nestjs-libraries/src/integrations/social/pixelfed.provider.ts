// ALTHAEION (18/12) — Pixelfed, porte de Mixpost (github.com/inovector/mixpost, AGPL-3.0, src/SocialProviders/Pixelfed) vers Postiz.
// Pixelfed parle l API de Mastodon : ce fournisseur reprend celui de Mastodon (publication, medias, commentaires) et ajoute ce que
// Mixpost faisait de propre a Pixelfed :
//   - une appli OAuth creee SUR LE SERVEUR de la personne (POST /api/v1/apps), comme Mixpost (CreatePixelfedAppController) ;
//   - les droits « read write » (ManagesOAuth.php) ;
//   - CHAQUE publication porte au moins une photo ou une video (ManagesResources::publishPost) ;
//   - les limites du serveur (caracteres, medias) lues sur /api/v1/instance a la connexion, 2 000 et 20 par defaut.
import {
  ClientInformation,
  PostDetails,
  PostResponse,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { MastodonProvider } from '@gitroom/nestjs-libraries/integrations/social/mastodon.provider';
import { ValidityMedia } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { getSsrfSafeDispatcher } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';
import { Integration } from '@prisma/client';
import dayjs from 'dayjs';

const PAR_DEFAUT = { maxChars: 2000, maxMedia: 20 };

@Rules(
  'Pixelfed is a photo and video network: every post needs at least one photo or video (up to the server limit, 20 by default); the caption is optional'
)
export class PixelfedProvider extends MastodonProvider {
  override identifier = 'pixelfed';
  override name = 'Pixelfed';
  override scopes = ['read', 'write'];
  override maxConcurrentJob = 5;
  override editor = 'normal' as const;

  override maxLength() {
    return PAR_DEFAUT.maxChars;
  }

  private retour() {
    return `${process.env.FRONTEND_URL}/integrations/social/pixelfed`;
  }

  // Chaque publication Pixelfed porte un media (Mixpost : « A Pixelfed post needs at least one photo or video. »)
  override async checkValidity(posts: Array<ValidityMedia[]>): Promise<string | true> {
    const [premier] = posts;
    if (!premier?.length) {
      return 'A Pixelfed post needs at least one photo or video';
    }
    if (premier.length > PAR_DEFAUT.maxMedia) {
      return `Pixelfed accepts up to ${PAR_DEFAUT.maxMedia} photos or videos per post`;
    }
    return true;
  }

  // L appli OAuth est creee sur le serveur de la personne (chaque serveur Pixelfed est independant).
  async externalUrl(url: string) {
    const form = new FormData();
    form.append('client_name', 'Althaeion');
    form.append('redirect_uris', this.retour());
    form.append('scopes', this.scopes.join(' '));
    form.append('website', process.env.FRONTEND_URL!);
    const { client_id, client_secret } = await (
      await fetch(url.replace(/\/+$/, '') + '/api/v1/apps', {
        method: 'POST',
        body: form,
        // @ts-ignore - option propre a undici : bloque les adresses internes (SSRF)
        dispatcher: getSsrfSafeDispatcher(),
      })
    ).json();
    return { client_id, client_secret };
  }

  protected override generateUrlDynamic(customUrl: string, state: string, clientId: string) {
    return `${customUrl.replace(/\/+$/, '')}/oauth/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(
      this.retour()
    )}&scope=${this.scopes.join('+')}&state=${state}`;
  }

  override async generateAuthUrl(external?: ClientInformation) {
    const state = makeId(6);
    return {
      url: this.generateUrlDynamic(external?.instanceUrl!, state, external?.client_id!),
      codeVerifier: makeId(10),
      state,
    };
  }

  protected override async dynamicAuthenticate(clientId: string, clientSecret: string, url: string, code: string) {
    const base = url.replace(/\/+$/, '');
    const form = new FormData();
    form.append('client_id', clientId);
    form.append('client_secret', clientSecret);
    form.append('code', code);
    form.append('grant_type', 'authorization_code');
    form.append('redirect_uri', this.retour());
    form.append('scope', this.scopes.join(' '));
    const jeton = await (await this.fetch(`${base}/oauth/token`, { method: 'POST', body: form })).json();
    const compte = await (
      await this.fetch(`${base}/api/v1/accounts/verify_credentials`, {
        headers: { Authorization: `Bearer ${jeton.access_token}` },
      })
    ).json();
    return {
      id: compte.id,
      name: compte.display_name || compte.acct,
      accessToken: jeton.access_token,
      refreshToken: 'null',
      expiresIn: dayjs().add(100, 'years').unix() - dayjs().unix(),
      picture: compte?.avatar || '',
      username: compte.username,
    };
  }

  override async authenticate(
    params: { code: string; codeVerifier: string; refresh?: string },
    clientInformation?: ClientInformation
  ) {
    return this.dynamicAuthenticate(
      clientInformation?.client_id!,
      clientInformation?.client_secret!,
      clientInformation?.instanceUrl!,
      params.code
    );
  }

  // L adresse du serveur de la personne, gardee chiffree a la connexion.
  private serveur(integration?: Integration) {
    try {
      const { instanceUrl } = JSON.parse(AuthService.fixedDecryption(integration?.customInstanceDetails || ''));
      return String(instanceUrl || '').replace(/\/+$/, '');
    } catch {
      return '';
    }
  }

  private exigeServeur(integration?: Integration) {
    const s = this.serveur(integration);
    if (!s) throw new Error('This Pixelfed account has no server address: connect it again');
    return s;
  }

  override async post(id: string, accessToken: string, postDetails: PostDetails[], integration: Integration): Promise<PostResponse[]> {
    return this.dynamicPost(id, accessToken, this.exigeServeur(integration), postDetails);
  }

  override async postPending(id: string, accessToken: string, postDetails: PostDetails[], integration: Integration): Promise<PostResponse[]> {
    return this.dynamicPostPending(id, accessToken, this.exigeServeur(integration), postDetails);
  }

  override async comment(
    id: string,
    postId: string,
    lastCommentId: string | undefined,
    accessToken: string,
    postDetails: PostDetails[],
    integration: Integration
  ): Promise<PostResponse[]> {
    return this.dynamicComment(id, postId, lastCommentId, accessToken, this.exigeServeur(integration), postDetails);
  }
}
