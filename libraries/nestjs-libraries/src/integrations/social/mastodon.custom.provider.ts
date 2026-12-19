// ALTHAEION (19/12) — Mastodon sur N IMPORTE QUEL serveur, comme Mixpost (github.com/inovector/mixpost, AGPL-3.0 :
// CreateMastodonAppController + SocialProviders/Mastodon). La version de Postiz etait desactivee et cassee :
//   - le retour de connexion allait vers /integrations/social/mastodon (le Mastodon OFFICIEL de la configuration) ;
//   - la publication partait sur MASTODON_URL (mastodon.social) au lieu du serveur de la personne ;
//   - generateAuthUrl avait une signature a 2 arguments que la 2.23.0 n appelle plus.
// Ici : l appli OAuth est creee sur le serveur choisi (POST /api/v1/apps), le retour revient sur CE fournisseur,
// l adresse du serveur est gardee chiffree avec le compte (customInstanceDetails) et sert a chaque publication.
import {
  ClientInformation,
  PostDetails,
  PostResponse,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { MastodonProvider } from '@gitroom/nestjs-libraries/integrations/social/mastodon.provider';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { getSsrfSafeDispatcher } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import { Integration } from '@prisma/client';
import dayjs from 'dayjs';

export class MastodonCustomProvider extends MastodonProvider {
  override identifier = 'mastodon-custom';
  override name = 'Mastodon (any server)';
  override maxConcurrentJob = 5;
  override editor = 'normal' as const;

  private retour() {
    return `${process.env.FRONTEND_URL}/integrations/social/mastodon-custom`;
  }

  private static propre(url: string) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  // L appli OAuth est creee sur le serveur de la personne (chaque serveur Mastodon est independant).
  async externalUrl(url: string) {
    const base = MastodonCustomProvider.propre(url);
    if (!/^https?:\/\//i.test(base)) {
      throw new Error('Enter the full server address, for example https://mastodon.social');
    }
    const form = new FormData();
    form.append('client_name', 'Althaeion');
    form.append('redirect_uris', this.retour());
    form.append('scopes', this.scopes.join(' '));
    form.append('website', process.env.FRONTEND_URL!);
    const reponse = await fetch(base + '/api/v1/apps', {
      method: 'POST',
      body: form,
      // @ts-ignore - option propre a undici : bloque les adresses internes (SSRF)
      dispatcher: getSsrfSafeDispatcher(),
    });
    const { client_id, client_secret } = await reponse.json().catch(() => ({} as any));
    if (!reponse.ok || !client_id || !client_secret) {
      throw new Error(`This server did not accept the connection (${reponse.status}): check the address`);
    }
    return { client_id, client_secret };
  }

  protected override generateUrlDynamic(customUrl: string, state: string, clientId: string) {
    return `${MastodonCustomProvider.propre(customUrl)}/oauth/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(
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
    const base = MastodonCustomProvider.propre(url);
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
      return MastodonCustomProvider.propre(instanceUrl);
    } catch {
      return '';
    }
  }

  private exigeServeur(integration?: Integration) {
    const s = this.serveur(integration);
    if (!s) throw new Error('This Mastodon account has no server address: connect it again');
    return s;
  }

  override async post(id: string, accessToken: string, postDetails: PostDetails[], integration?: Integration): Promise<PostResponse[]> {
    return this.dynamicPost(id, accessToken, this.exigeServeur(integration), postDetails);
  }

  override async comment(
    id: string,
    postId: string,
    lastCommentId: string | undefined,
    accessToken: string,
    postDetails: PostDetails[],
    integration?: Integration
  ): Promise<PostResponse[]> {
    return this.dynamicComment(id, postId, lastCommentId, accessToken, this.exigeServeur(integration), postDetails);
  }
}
