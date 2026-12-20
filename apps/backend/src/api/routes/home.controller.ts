// ALTHAEION (20/12) — page « Home », portee de Mixpost (HomeController.php + Widgets/GetAttentionItems, GetContentRunway,
// GetScheduleTimeline, GetConsistency ; AGPL-3.0) vers Postiz. Memes regles que Mixpost :
//   - attention : publications en echec des 14 derniers jours, comptes a reconnecter ;
//   - runway : les 14 prochains jours (aujourd hui compris), un jour est « couvert » par une publication prevue OU deja partie ;
//   - timeline : aujourd hui et demain, heure par heure ;
//   - consistency : les publications parties sur 365 jours, une colonne par semaine.
// Postiz cree une publication PAR compte dans un meme « group » : on compte par groupe, comme Mixpost compte une publication
// pour plusieurs comptes. Le fuseau et le premier jour de semaine viennent de la page (reglages de la personne).
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { prismaServices } from '@gitroom/nestjs-libraries/services/services.overrides';

dayjs.extend(utc);
dayjs.extend(timezone);

const ECHECS_RECENTS = 14;
const RUNWAY = 14;
const ANNEE = 365;

const fuseauValide = (tz?: string) => {
  try {
    if (tz && dayjs().tz(tz).isValid()) return tz;
  } catch {
    /* fuseau inconnu */
  }
  return 'UTC';
};

const extrait = (html: string) =>
  String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

const premiereImage = (image?: string | null) => {
  try {
    const l = JSON.parse(image || '[]');
    const p = Array.isArray(l) ? l.find((x: any) => x && (x.path || x.thumbnail)) : null;
    return p ? String(p.thumbnail || p.path) : null;
  } catch {
    return null;
  }
};

@ApiTags('Home')
@Controller('/home')
export class HomeController {
  @Get('/overview')
  async overview(@GetOrgFromRequest() org: Organization, @Query('tz') tzBrut?: string, @Query('weekStart') ws?: string) {
    const tz = fuseauValide(tzBrut);
    const debutSemaine = ws === '0' ? 0 : 1;
    const db = prismaServices() as any;
    const base = { organizationId: org.id, deletedAt: null, parentPostId: null };
    const maintenant = dayjs().tz(tz);
    const aujourdhui = maintenant.startOf('day');
    const jour = (d: Date) => dayjs(d).tz(tz).format('YYYY-MM-DD');

    // --- attention
    const [echecs, aReconnecter] = await Promise.all([
      db.post.findMany({
        where: { ...base, state: 'ERROR', publishDate: { gte: dayjs().subtract(ECHECS_RECENTS, 'day').toDate() } },
        select: { group: true },
        distinct: ['group'],
      }),
      db.integration.findMany({
        where: { organizationId: org.id, deletedAt: null, disabled: false, OR: [{ refreshNeeded: true }, { inBetweenSteps: true }] },
        select: { id: true, name: true, providerIdentifier: true, picture: true },
      }),
    ]);

    // --- runway (14 jours)
    const finRunway = aujourdhui.add(RUNWAY - 1, 'day').endOf('day');
    const prevues = await db.post.findMany({
      where: { ...base, state: { in: ['QUEUE', 'PUBLISHED'] }, publishDate: { gte: aujourdhui.toDate(), lte: finRunway.toDate() } },
      select: { group: true, publishDate: true },
    });
    const parJour = new Map<string, Set<string>>();
    for (const p of prevues) {
      const k = jour(p.publishDate);
      if (!parJour.has(k)) parJour.set(k, new Set());
      parJour.get(k)!.add(p.group);
    }
    const joursRunway = Array.from({ length: RUNWAY }, (_, i) => {
      const d = aujourdhui.add(i, 'day');
      return { date: d.format('YYYY-MM-DD'), label: d.format('ddd, MMM D'), count: parJour.get(d.format('YYYY-MM-DD'))?.size || 0 };
    });
    let runwayDays = 0;
    for (const d of joursRunway) {
      if (!d.count) break;
      runwayDays++;
    }
    const jamais = !(await db.post.findFirst({ where: { ...base, state: { in: ['QUEUE', 'PUBLISHED'] } }, select: { id: true } }));

    // --- timeline (aujourd hui et demain)
    const demainFin = aujourdhui.add(1, 'day').endOf('day');
    const proches = await db.post.findMany({
      where: { ...base, state: { not: 'DRAFT' }, publishDate: { gte: aujourdhui.toDate(), lte: demainFin.toDate() } },
      select: { id: true, group: true, publishDate: true, state: true, content: true, image: true, integration: { select: { name: true, providerIdentifier: true, picture: true } } },
      orderBy: { publishDate: 'asc' },
    });
    const groupes = new Map<string, any>();
    for (const p of proches) {
      const g = groupes.get(p.group);
      if (g) {
        g.accounts.push({ name: p.integration?.name, provider: p.integration?.providerIdentifier, picture: p.integration?.picture });
        continue;
      }
      groupes.set(p.group, {
        id: p.id,
        group: p.group,
        date: jour(p.publishDate),
        time: dayjs(p.publishDate).tz(tz).format('HH:mm'),
        status: p.state,
        excerpt: extrait(p.content),
        image: premiereImage(p.image),
        accounts: [{ name: p.integration?.name, provider: p.integration?.providerIdentifier, picture: p.integration?.picture }],
      });
    }
    const timeline = [0, 1].map((i) => {
      const d = aujourdhui.add(i, 'day');
      const k = d.format('YYYY-MM-DD');
      return { date: k, is_today: i === 0, label: d.format('ddd, MMM D'), items: [...groupes.values()].filter((x) => x.date === k) };
    });

    // --- consistency (365 jours, publications parties)
    const debutAnnee = aujourdhui.subtract(ANNEE - 1, 'day');
    const parties = await db.post.findMany({
      where: { ...base, state: 'PUBLISHED', publishDate: { gte: debutAnnee.toDate(), lte: maintenant.endOf('day').toDate() } },
      select: { group: true, publishDate: true },
    });
    const parJourPublie = new Map<string, Set<string>>();
    for (const p of parties) {
      const k = jour(p.publishDate);
      if (!parJourPublie.has(k)) parJourPublie.set(k, new Set());
      parJourPublie.get(k)!.add(p.group);
    }
    const jours = Array.from({ length: ANNEE }, (_, i) => {
      const d = debutAnnee.add(i, 'day');
      return { date: d.format('YYYY-MM-DD'), label: d.format('MMM D'), count: parJourPublie.get(d.format('YYYY-MM-DD'))?.size || 0 };
    });
    const avant = (debutAnnee.day() - debutSemaine + 7) % 7;
    const apres = 6 - ((aujourdhui.day() - debutSemaine + 7) % 7);
    const cases = [...Array(avant).fill(null), ...jours, ...Array(apres).fill(null)];
    const weeks: Array<{ days: any[] }> = [];
    for (let i = 0; i < cases.length; i += 7) weeks.push({ days: cases.slice(i, i + 7) });
    const weekdays = Array.from({ length: 7 }, (_, i) => dayjs().day((debutSemaine + i) % 7).format('ddd'));
    let streak = 0;
    for (let i = jours.length - 1; i >= 0; i--) {
      if (!jours[i].count) {
        if (i === jours.length - 1) continue; // aujourd hui pas encore publie : la serie d hier compte encore
        break;
      }
      streak++;
    }

    return {
      timezone: tz,
      attention: {
        failed_posts: echecs.length,
        unauthorized_accounts: aReconnecter.map((a: any) => ({ id: a.id, name: a.name, provider: a.providerIdentifier, picture: a.picture })),
      },
      runway: { days: joursRunway, runway_days: runwayDays, total: joursRunway.reduce((s, d) => s + d.count, 0), never_scheduled: jamais },
      timeline,
      consistency: { weeks, weekdays, active_days: jours.filter((d) => d.count > 0).length, total_days: ANNEE, current_streak: streak },
    };
  }

  // ALTHAEION (20/12) — onglet « Autolists » du Planning : les publications qui se repetent (« Repeat post every… »).
  // La liste ordinaire les exclut (intervalInDays: null), on les lit donc ici, une ligne par groupe.
  @Get('/autolists')
  async autolists(@GetOrgFromRequest() org: Organization) {
    const db = prismaServices() as any;
    const posts = await db.post.findMany({
      where: { organizationId: org.id, deletedAt: null, parentPostId: null, intervalInDays: { not: null } },
      orderBy: { publishDate: 'desc' },
      take: 200,
      select: {
        id: true,
        group: true,
        content: true,
        publishDate: true,
        intervalInDays: true,
        state: true,
        integration: { select: { id: true, name: true, providerIdentifier: true, picture: true } },
      },
    });
    const vus = new Set<string>();
    return posts.filter((p: any) => (vus.has(p.group) ? false : (vus.add(p.group), true)));
  }

  // ALTHAEION (20/12) — page « Reporting » : les publications parties sur la periode (une par compte), avec leur
  // premiere image ; les chiffres de chacune sont lus ensuite par GET /analytics/post/:id (le reseau les donne).
  @Get('/report')
  async report(@GetOrgFromRequest() org: Organization, @Query('days') joursBruts?: string) {
    const jours = [7, 30, 90].includes(Number(joursBruts)) ? Number(joursBruts) : 30;
    const db = prismaServices() as any;
    const depuis = dayjs.utc().subtract(jours, 'day').toDate();
    const posts = await db.post.findMany({
      where: {
        organizationId: org.id,
        deletedAt: null,
        parentPostId: null,
        state: 'PUBLISHED',
        publishDate: { gte: depuis },
        integration: { deletedAt: null },
      },
      orderBy: { publishDate: 'desc' },
      take: 200,
      select: {
        id: true,
        group: true,
        content: true,
        image: true,
        publishDate: true,
        releaseId: true,
        releaseURL: true,
        integration: { select: { id: true, name: true, providerIdentifier: true, picture: true } },
      },
    });
    return {
      days: jours,
      total: posts.length,
      posts: posts.map((p: any) => {
        let image = '';
        try {
          const liste = JSON.parse(p.image || '[]');
          const m = Array.isArray(liste) ? liste.find((x: any) => x && (x.thumbnail || x.path)) : null;
          image = m ? String(m.thumbnail || m.path) : '';
        } catch {
          image = '';
        }
        return { ...p, image, excerpt: extrait(p.content).slice(0, 160) };
      }),
    };
  }
}
