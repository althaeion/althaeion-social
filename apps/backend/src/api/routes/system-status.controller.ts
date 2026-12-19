// ALTHAEION (18/12) — page « System status », portee de Mixpost (SystemStatusController.php, AGPL-3.0-or-later) vers Postiz.
// Mixpost montre : environnement, mode debug, Horizon (les ouvriers), la connexion de file, le dernier passage du
// planificateur, les versions et les pilotes. Postiz n avait rien de tel : ici, le meme tableau, branche sur ce que
// Postiz utilise vraiment (Postgres, Redis, Temporal + ses ouvriers, stockage des medias, FFmpeg).
import { Controller, Get, HttpException, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { Request } from 'express';
import { execFile } from 'node:child_process';
import { access, constants } from 'node:fs/promises';
import { Connection } from '@temporalio/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';

type Variant = 'success' | 'warning' | 'error';
type Check = { variant: Variant; message: string; hint?: string };

const avecDelai = <T>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);

const minutesDepuis = (d: Date) =>
  Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));

const ilYA = (minutes: number) =>
  minutes < 1
    ? 'just now'
    : minutes < 60
    ? `${minutes} minute(s) ago`
    : minutes < 2880
    ? `${Math.round(minutes / 60)} hour(s) ago`
    : `${Math.round(minutes / 1440)} day(s) ago`;

@ApiTags('System')
@Controller('/system')
export class SystemStatusController {
  constructor(private _prisma: PrismaService) {}

  private assertAdmin(org: Organization & { users?: any[] }) {
    const role = org?.users?.[0]?.role || org?.users?.[0]?.users?.role;
    if (!['ADMIN', 'SUPERADMIN'].includes(role)) {
      throw new HttpException('Only workspace admins can see the system status', 403);
    }
  }

  private async base(): Promise<{ check: Check; version: string }> {
    try {
      const rows = await avecDelai(
        this._prisma.$queryRawUnsafe<{ version: string }[]>('select version() as version'),
        5000
      );
      const version = String(rows?.[0]?.version || '').split(' on ')[0];
      return { check: { variant: 'success', message: 'Connected' }, version };
    } catch (e: any) {
      return {
        check: { variant: 'error', message: 'Cannot reach the database', hint: String(e?.message || e).slice(0, 200) },
        version: '',
      };
    }
  }

  private async redis(): Promise<{ check: Check; version: string }> {
    if (!process.env.REDIS_URL) {
      return {
        check: {
          variant: 'warning',
          message: 'Not configured (in-memory fallback)',
          hint: 'Set REDIS_URL so sessions, rate limits and caches survive a restart.',
        },
        version: '',
      };
    }
    try {
      const pong = await avecDelai(ioRedis.ping(), 4000);
      const info = await avecDelai(ioRedis.info('server'), 4000).catch(() => '');
      const version = /redis_version:([^\r\n]+)/.exec(info)?.[1] || '';
      return { check: { variant: pong === 'PONG' ? 'success' : 'warning', message: pong === 'PONG' ? 'Connected' : String(pong) }, version };
    } catch (e: any) {
      return {
        check: { variant: 'error', message: 'Cannot reach Redis', hint: String(e?.message || e).slice(0, 200) },
        version: '',
      };
    }
  }

  // L equivalent d Horizon : le serveur Temporal ET les ouvriers qui ecoutent la file principale.
  private async temporal(): Promise<{ server: Check; workers: Check; version: string }> {
    const address = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
    const namespace = process.env.TEMPORAL_NAMESPACE || 'default';
    let connection: Connection | undefined;
    try {
      connection = await avecDelai(
        Connection.connect({
          address,
          ...(process.env.TEMPORAL_TLS === 'true' ? { tls: true } : {}),
          ...(process.env.TEMPORAL_API_KEY ? { apiKey: process.env.TEMPORAL_API_KEY } : {}),
        }),
        6000
      );
      const svc = connection.workflowService;
      const info: any = await avecDelai(svc.getSystemInfo({}), 6000).catch(() => ({}));
      await avecDelai(svc.describeNamespace({ namespace }), 6000);
      // 19/12 (vu en vrai) : quand Althaeion reveille l outil, les ouvriers reprennent leur ecoute quelques secondes APRES la
      // premiere requete. Zero ecouteur : on regarde encore deux fois, 3 s d ecart, avant de dire que personne n ecoute.
      let pollers = 0;
      for (let essai = 0; essai < 3; essai += 1) {
        try {
          const q: any = await avecDelai(
            svc.describeTaskQueue({ namespace, taskQueue: { name: 'main' }, taskQueueType: 1 }),
            6000
          );
          pollers = (q?.pollers || []).length;
        } catch {
          pollers = -1;
        }
        if (pollers !== 0) break;
        await new Promise((r) => setTimeout(r, 3000));
      }
      return {
        server: { variant: 'success', message: `Connected (${address}, namespace ${namespace})` },
        workers:
          pollers > 0
            ? { variant: 'success', message: `${pollers} worker(s) listening` }
            : pollers === 0
            ? { variant: 'error', message: 'No worker is listening', hint: 'Start the orchestrator: scheduled posts will not be published until it runs.' }
            : { variant: 'warning', message: 'Unknown (the task queue could not be read)' },
        version: String(info?.serverVersion || ''),
      };
    } catch (e: any) {
      const m = String(e?.message || e).slice(0, 200);
      return {
        server: { variant: 'error', message: `Cannot reach Temporal at ${address}`, hint: m },
        workers: { variant: 'error', message: 'Unknown (Temporal is unreachable)' },
        version: '',
      };
    } finally {
      await connection?.close().catch(() => {});
    }
  }

  // L equivalent du « dernier passage du planificateur » de Mixpost : la derniere publication reelle,
  // et les messages en retard (date passee, encore en file).
  private async planning(orgId: string): Promise<{ last: Check; late: Check; errors: Check }> {
    try {
      const [dernier, enRetard, erreurs] = await Promise.all([
        this._prisma.post.findFirst({
          where: { organizationId: orgId, state: 'PUBLISHED', deletedAt: null },
          orderBy: { updatedAt: 'desc' },
          select: { updatedAt: true },
        }),
        this._prisma.post.count({
          where: {
            organizationId: orgId,
            state: 'QUEUE',
            deletedAt: null,
            publishDate: { lt: new Date(Date.now() - 15 * 60000) },
          },
        }),
        this._prisma.post.count({
          where: {
            organizationId: orgId,
            state: 'ERROR',
            deletedAt: null,
            updatedAt: { gt: new Date(Date.now() - 24 * 3600000) },
          },
        }),
      ]);
      return {
        last: dernier
          ? { variant: 'success', message: `Last post published ${ilYA(minutesDepuis(dernier.updatedAt))}` }
          : { variant: 'warning', message: 'No post has been published yet' },
        late: enRetard
          ? { variant: 'error', message: `${enRetard} post(s) are more than 15 minutes late`, hint: 'Check that the workers are listening.' }
          : { variant: 'success', message: 'No post is late' },
        errors: erreurs
          ? { variant: 'warning', message: `${erreurs} post(s) failed in the last 24 hours` }
          : { variant: 'success', message: 'No failed post in the last 24 hours' },
      };
    } catch (e: any) {
      const c: Check = { variant: 'error', message: 'Unknown (the database could not be read)' };
      return { last: c, late: c, errors: c };
    }
  }

  private ffmpeg(): Promise<{ check: Check; version: string }> {
    return new Promise((resolve) => {
      execFile('ffmpeg', ['-version'], { timeout: 4000, windowsHide: true }, (err, out) => {
        if (err) {
          resolve({
            check: { variant: 'warning', message: 'Not installed', hint: 'Video thumbnails and some video checks need FFmpeg.' },
            version: '',
          });
          return;
        }
        const version = /ffmpeg version (\S+)/.exec(String(out))?.[1] || '';
        resolve({ check: { variant: 'success', message: 'Installed' }, version });
      });
    });
  }

  private async stockage(): Promise<{ check: Check; provider: string; directory: string }> {
    const provider = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
    if (provider !== 'local') {
      const ok = !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_BUCKETNAME);
      return {
        check: ok
          ? { variant: 'success', message: `${provider} storage configured` }
          : { variant: 'error', message: `${provider} storage is missing its bucket settings` },
        provider,
        directory: '',
      };
    }
    const directory = process.env.UPLOAD_DIRECTORY || '';
    if (!directory) {
      return { check: { variant: 'error', message: 'UPLOAD_DIRECTORY is not set' }, provider, directory };
    }
    try {
      await access(directory, constants.W_OK);
      return { check: { variant: 'success', message: 'Upload folder is writable' }, provider, directory };
    } catch {
      return { check: { variant: 'error', message: 'Upload folder is missing or read-only' }, provider, directory };
    }
  }

  @Get('/status')
  async status(@GetOrgFromRequest() org: Organization, @Req() req: Request) {
    this.assertAdmin(org as any);
    const [db, redis, temporal, planning, ffmpeg, stockage] = await Promise.all([
      this.base(),
      this.redis(),
      this.temporal(),
      this.planning(org.id),
      this.ffmpeg(),
      this.stockage(),
    ]);
    const env = process.env.NODE_ENV || 'development';
    return {
      checkedAt: new Date().toISOString(),
      health: [
        { key: 'environment', label: 'Environment', variant: env === 'production' ? 'success' : 'warning', message: env },
        { key: 'database', label: 'Database', ...db.check },
        { key: 'redis', label: 'Redis', ...redis.check },
        { key: 'temporal', label: 'Scheduler (Temporal)', ...temporal.server },
        { key: 'workers', label: 'Publishing workers', ...temporal.workers },
        { key: 'last', label: 'Last publication', ...planning.last },
        { key: 'late', label: 'Late posts', ...planning.late },
        { key: 'errors', label: 'Failed posts', ...planning.errors },
        { key: 'storage', label: 'Media storage', ...stockage.check },
        { key: 'ffmpeg', label: 'FFmpeg', ...ffmpeg.check },
      ],
      versions: [
        { label: 'Node.js', value: process.version },
        { label: 'PostgreSQL', value: db.version },
        { label: 'Redis', value: redis.version },
        { label: 'Temporal server', value: temporal.version },
        { label: 'FFmpeg', value: ffmpeg.version },
      ].filter((v) => v.value),
      drivers: [
        { label: 'Frontend URL', value: process.env.FRONTEND_URL || '' },
        { label: 'Backend URL', value: process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_INTERNAL_URL || '' },
        { label: 'Media storage', value: stockage.provider },
        { label: 'Upload folder', value: stockage.directory },
        { label: 'Temporal namespace', value: process.env.TEMPORAL_NAMESPACE || 'default' },
        { label: 'User agent', value: String(req.headers['user-agent'] || '') },
      ].filter((v) => v.value),
    };
  }
}
