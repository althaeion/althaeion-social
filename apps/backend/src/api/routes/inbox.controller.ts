// ALTHAEION (20/12) — page « Inbox » : les mentions et les reponses que recoivent les comptes connectes, groupees
// par personne, avec la reponse depuis l appli, l etat lu / resolu, des notes d equipe et des reponses rapides.
// Reseaux lus : Mastodon (tout serveur) et Bluesky — leurs API donnent les mentions sans validation d application.
// Les autres reseaux sont listes a part (« not supported ») plutot que montres vides comme s ils n avaient rien recu.
import { Body, Controller, Delete, Get, HttpException, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Integration, Organization } from '@prisma/client';
import { BskyAgent } from '@atproto/api';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { prismaServices } from '@gitroom/nestjs-libraries/services/services.overrides';
import { AuthService } from '@gitroom/helpers/auth/auth.service';

const LUS = ['mastodon', 'mastodon-custom', 'bluesky'];
const DELAI = 15_000;

const REPONSES_DE_DEPART = [
  { title: 'Thanks for sharing!', text: 'Thanks for sharing!' },
  { title: 'So glad you like it!', text: 'So glad you like it!' },
  { title: 'Happy to read this!', text: 'So happy to read this!' },
  { title: 'Glad it is useful', text: 'So glad it is useful to you!' },
  { title: 'We will get back to you', text: 'Thanks for reaching out, we will get back to you shortly.' },
];

type Message = {
  id: string;
  text: string;
  date: string;
  url?: string;
  kind: string;
  // ce qu il faut pour repondre a CE message
  reply: Record<string, string>;
};

type Conversation = {
  key: string;
  integration: { id: string; name: string; identifier: string; picture: string };
  author: { id: string; name: string; handle: string; avatar: string; url?: string };
  messages: Message[];
};

const texteDe = (html: string) =>
  String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

const avecDelai = async (url: string, init: RequestInit = {}) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), DELAI);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
};

const serveurMastodon = (integration: Integration) => {
  if (integration.providerIdentifier === 'mastodon-custom') {
    try {
      const { instanceUrl } = JSON.parse(AuthService.fixedDecryption(integration.customInstanceDetails || ''));
      return String(instanceUrl || '').trim().replace(/\/+$/, '');
    } catch {
      return '';
    }
  }
  return (process.env.MASTODON_URL || 'https://mastodon.social').replace(/\/+$/, '');
};

const agentBluesky = async (integration: Integration) => {
  const body = JSON.parse(AuthService.fixedDecryption(integration.customInstanceDetails || ''));
  const agent = new BskyAgent({ service: body.service });
  await agent.login({ identifier: body.identifier, password: body.password });
  return agent;
};

const resume = (integration: Integration) => ({
  id: integration.id,
  name: integration.name,
  identifier: integration.providerIdentifier,
  picture: integration.picture || '',
});

async function lireMastodon(integration: Integration): Promise<Conversation[]> {
  const url = serveurMastodon(integration);
  if (!url) throw new Error('The server address of this account is missing');
  const r = await avecDelai(`${url}/api/v1/notifications?types[]=mention&limit=40`, {
    headers: { Authorization: `Bearer ${integration.token}` },
  });
  if (r.status === 401 || r.status === 403) throw new Error('The account must be reconnected');
  if (!r.ok) throw new Error(`The server answered ${r.status}`);
  const liste = (await r.json()) as any[];
  const parAuteur = new Map<string, Conversation>();
  for (const n of liste || []) {
    if (!n?.status || !n?.account) continue;
    const key = `${integration.id}:${n.account.id}`;
    const c =
      parAuteur.get(key) ||
      ({
        key,
        integration: resume(integration),
        author: {
          id: String(n.account.id),
          name: n.account.display_name || n.account.username || n.account.acct,
          handle: `@${n.account.acct}`,
          avatar: n.account.avatar || '',
          url: n.account.url,
        },
        messages: [],
      } as Conversation);
    c.messages.push({
      id: String(n.status.id),
      text: texteDe(n.status.content),
      date: n.status.created_at || n.created_at,
      url: n.status.url,
      kind: n.status.in_reply_to_id ? 'reply' : 'mention',
      reply: { statusId: String(n.status.id), acct: n.account.acct, visibility: n.status.visibility || 'public' },
    });
    parAuteur.set(key, c);
  }
  return [...parAuteur.values()];
}

async function lireBluesky(integration: Integration): Promise<Conversation[]> {
  let agent: BskyAgent;
  try {
    agent = await agentBluesky(integration);
  } catch {
    throw new Error('The account must be reconnected');
  }
  const { data } = await agent.listNotifications({ limit: 50 });
  const parAuteur = new Map<string, Conversation>();
  for (const n of data.notifications || []) {
    if (!['reply', 'mention', 'quote'].includes(n.reason)) continue;
    const record: any = n.record || {};
    const key = `${integration.id}:${n.author.did}`;
    const c =
      parAuteur.get(key) ||
      ({
        key,
        integration: resume(integration),
        author: {
          id: n.author.did,
          name: n.author.displayName || n.author.handle,
          handle: `@${n.author.handle}`,
          avatar: n.author.avatar || '',
          url: `https://bsky.app/profile/${n.author.handle}`,
        },
        messages: [],
      } as Conversation);
    const rkey = String(n.uri).split('/').pop();
    c.messages.push({
      id: n.uri,
      text: String(record.text || ''),
      date: record.createdAt || n.indexedAt,
      url: `https://bsky.app/profile/${n.author.handle}/post/${rkey}`,
      kind: n.reason,
      reply: {
        uri: n.uri,
        cid: n.cid,
        rootUri: record.reply?.root?.uri || n.uri,
        rootCid: record.reply?.root?.cid || n.cid,
      },
    });
    parAuteur.set(key, c);
  }
  return [...parAuteur.values()];
}

@ApiTags('Inbox')
@Controller('/inbox')
export class InboxController {
  private db() {
    return prismaServices() as any;
  }

  private async comptes(org: Organization) {
    return (await this.db().integration.findMany({
      where: { organizationId: org.id, deletedAt: null },
    })) as Integration[];
  }

  @Get('/')
  async list(@GetOrgFromRequest() org: Organization) {
    const comptes = await this.comptes(org);
    const actifs = comptes.filter((c) => !c.disabled);
    const lus = actifs.filter((c) => LUS.includes(c.providerIdentifier));
    const nonPrisEnCharge = actifs
      .filter((c) => !LUS.includes(c.providerIdentifier))
      .map(resume);

    const erreurs: { integration: string; message: string }[] = [];
    const resultats = await Promise.all(
      lus.map(async (c) => {
        try {
          return c.providerIdentifier === 'bluesky' ? await lireBluesky(c) : await lireMastodon(c);
        } catch (e: any) {
          erreurs.push({
            integration: c.name,
            message: e?.name === 'AbortError' ? 'The network did not answer in time' : e?.message || 'Could not be read',
          });
          return [] as Conversation[];
        }
      })
    );
    const conversations = resultats.flat();
    const cles = conversations.map((c) => c.key);

    const [etats, envoyes, notes] = await Promise.all([
      this.db().inboxConversation.findMany({ where: { organizationId: org.id, key: { in: cles } } }),
      this.db().inboxSentReply.findMany({ where: { organizationId: org.id, key: { in: cles } } }),
      this.db().inboxNote.groupBy({ by: ['key'], where: { organizationId: org.id, key: { in: cles } }, _count: true }),
    ]);
    const etatDe = new Map<string, any>(etats.map((e: any) => [e.key, e]));
    const notesDe = new Map<string, number>(notes.map((n: any) => [n.key, n._count]));

    const sortie = conversations
      .map((c) => {
        const tri = [...c.messages].sort((a, b) => +new Date(a.date) - +new Date(b.date));
        const dernier = tri[tri.length - 1];
        const etat = etatDe.get(c.key);
        const unread = !etat?.readAt || tri.some((m) => +new Date(m.date) > +new Date(etat.readAt));
        return {
          ...c,
          messages: tri,
          sent: envoyes
            .filter((s: any) => s.key === c.key)
            .map((s: any) => ({ id: s.id, text: s.text, date: s.createdAt, url: s.url })),
          lastDate: dernier?.date,
          lastText: dernier?.text || '',
          unread,
          resolved: !!etat?.resolved && !unread,
          notes: notesDe.get(c.key) || 0,
        };
      })
      .sort((a, b) => +new Date(b.lastDate || 0) - +new Date(a.lastDate || 0));

    return {
      conversations: sortie,
      read: lus.map(resume),
      notSupported: nonPrisEnCharge,
      errors: erreurs,
    };
  }

  private async etat(org: Organization, key: string, data: Record<string, any>) {
    return this.db().inboxConversation.upsert({
      where: { organizationId_key: { organizationId: org.id, key } },
      create: { organizationId: org.id, key, ...data },
      update: data,
    });
  }

  @Post('/state')
  async state(
    @GetOrgFromRequest() org: Organization,
    @Body() body: { key: string; read?: boolean; resolved?: boolean }
  ) {
    if (!body?.key || typeof body.key !== 'string') throw new HttpException('key is required', 400);
    const data: Record<string, any> = {};
    if (typeof body.read === 'boolean') data.readAt = body.read ? new Date() : null;
    if (typeof body.resolved === 'boolean') {
      data.resolved = body.resolved;
      if (body.resolved) data.readAt = new Date();
    }
    await this.etat(org, body.key, data);
    return { ok: true };
  }

  @Post('/reply')
  async reply(
    @GetOrgFromRequest() org: Organization,
    @Body() body: { key: string; text: string; reply: Record<string, string> }
  ) {
    const text = String(body?.text || '').trim();
    if (!text) throw new HttpException('Write a reply first', 400);
    if (text.length > 3000) throw new HttpException('The reply is too long', 400);
    const integrationId = String(body?.key || '').split(':')[0];
    const compte = (await this.comptes(org)).find((c) => c.id === integrationId && !c.disabled);
    if (!compte || !LUS.includes(compte.providerIdentifier)) {
      throw new HttpException('This account cannot send replies from here', 400);
    }
    const r = body.reply || {};
    let url: string | undefined;

    if (compte.providerIdentifier === 'bluesky') {
      if (!r.uri || !r.cid) throw new HttpException('The message to answer is missing', 400);
      if (text.length > 300) throw new HttpException('Bluesky replies are limited to 300 characters', 400);
      let agent: BskyAgent;
      try {
        agent = await agentBluesky(compte);
      } catch {
        throw new HttpException('The account must be reconnected', 400);
      }
      const envoi = await agent.post({
        text,
        createdAt: new Date().toISOString(),
        reply: { root: { uri: r.rootUri || r.uri, cid: r.rootCid || r.cid }, parent: { uri: r.uri, cid: r.cid } },
      });
      const profil = compte.profile || '';
      url = profil ? `https://bsky.app/profile/${profil}/post/${String(envoi.uri).split('/').pop()}` : undefined;
    } else {
      if (!r.statusId || !r.acct) throw new HttpException('The message to answer is missing', 400);
      const serveur = serveurMastodon(compte);
      const status = text.includes(`@${r.acct}`) ? text : `@${r.acct} ${text}`;
      const rep = await avecDelai(`${serveur}/api/v1/statuses`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${compte.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          in_reply_to_id: r.statusId,
          visibility: ['public', 'unlisted', 'private', 'direct'].includes(r.visibility) ? r.visibility : 'public',
        }),
      });
      if (rep.status === 401 || rep.status === 403) throw new HttpException('The account must be reconnected', 400);
      if (!rep.ok) throw new HttpException(`The server refused the reply (${rep.status})`, 400);
      url = (await rep.json())?.url;
    }

    const envoye = await this.db().inboxSentReply.create({
      data: { organizationId: org.id, key: body.key, text, url: url || null },
    });
    await this.etat(org, body.key, { readAt: new Date() });
    return { id: envoye.id, text, date: envoye.createdAt, url };
  }

  @Get('/notes/:key')
  async notes(@GetOrgFromRequest() org: Organization, @Param('key') key: string) {
    return this.db().inboxNote.findMany({
      where: { organizationId: org.id, key },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post('/notes/:key')
  async addNote(
    @GetOrgFromRequest() org: Organization,
    @Param('key') key: string,
    @Body() body: { text: string }
  ) {
    const text = String(body?.text || '').trim();
    if (!text) throw new HttpException('Write the note first', 400);
    if (text.length > 2000) throw new HttpException('The note is too long', 400);
    return this.db().inboxNote.create({ data: { organizationId: org.id, key, text } });
  }

  @Delete('/notes/:key/:id')
  async deleteNote(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    await this.db().inboxNote.deleteMany({ where: { id, organizationId: org.id } });
    return { ok: true };
  }

  @Get('/saved')
  async saved(@GetOrgFromRequest() org: Organization) {
    const db = this.db();
    const liste = await db.inboxSavedReply.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'asc' },
    });
    if (liste.length) return liste;
    // premiere ouverture : quelques reponses a modifier ou supprimer
    for (const r of REPONSES_DE_DEPART) {
      await db.inboxSavedReply.create({ data: { organizationId: org.id, ...r } });
    }
    return db.inboxSavedReply.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: 'asc' } });
  }

  @Post('/saved')
  async addSaved(@GetOrgFromRequest() org: Organization, @Body() body: { title?: string; text: string }) {
    const text = String(body?.text || '').trim();
    if (!text) throw new HttpException('Write the reply first', 400);
    const title = String(body?.title || text).trim().slice(0, 80);
    return this.db().inboxSavedReply.create({ data: { organizationId: org.id, title, text: text.slice(0, 2000) } });
  }

  @Delete('/saved/:id')
  async deleteSaved(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    await this.db().inboxSavedReply.deleteMany({ where: { id, organizationId: org.id } });
    return { ok: true };
  }
}
