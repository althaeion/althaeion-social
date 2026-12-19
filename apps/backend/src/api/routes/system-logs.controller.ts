// ALTHAEION (18/12) — page « Logs », portee de Mixpost (SystemLogsController.php + Support/SystemLogs.php,
// AGPL-3.0-or-later) vers Postiz. Mixpost lit storage/logs/*.log ; ici : LOG_DIRECTORY s il est donne, sinon les journaux
// que pm2 ecrit deja pour chaque application (backend-out.log, backend-error.log, frontend-…, orchestrator-…).
// Difference voulue avec Mixpost : on montre la FIN du fichier (les dernieres lignes, celles qui servent), pas son debut.
import { Controller, Delete, Get, HttpException, Param, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { Response } from 'express';
import { createReadStream } from 'node:fs';
import { existsSync } from 'node:fs';
import { open, readdir, stat, truncate } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';

const LIMITE = 3 * 1024 * 1024; // comme Mixpost : 3 Mo affiches au plus
const NOM_VALIDE = /^[a-z0-9][a-z0-9._-]{0,80}\.log$/i;

const dossier = () => {
  const candidats = [
    process.env.LOG_DIRECTORY,
    process.env.PM2_HOME && path.join(process.env.PM2_HOME, 'logs'),
    path.join(os.homedir(), '.pm2', 'logs'),
    '/app/logs',
  ].filter(Boolean) as string[];
  return path.resolve(candidats.find((d) => existsSync(d)) || candidats[0]);
};

const taille = (n: number) =>
  n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;

@ApiTags('System')
@Controller('/system/logs')
export class SystemLogsController {
  private assertAdmin(org: Organization & { users?: any[] }) {
    const role = org?.users?.[0]?.role || org?.users?.[0]?.users?.role;
    if (!['ADMIN', 'SUPERADMIN'].includes(role)) {
      throw new HttpException('Only workspace admins can read the logs', 403);
    }
  }

  // Le nom vient de l URL : il doit etre un simple nom de fichier .log DU dossier des journaux (pas de ../).
  private async chemin(nom: string) {
    if (!NOM_VALIDE.test(nom || '')) throw new HttpException('Unknown log file', 404);
    const base = dossier();
    const f = path.resolve(base, nom);
    if (path.dirname(f) !== base) throw new HttpException('Unknown log file', 404);
    const s = await stat(f).catch(() => null);
    if (!s?.isFile()) throw new HttpException('Unknown log file', 404);
    return { f, s };
  }

  @Get('/')
  async list(@GetOrgFromRequest() org: Organization) {
    this.assertAdmin(org as any);
    const base = dossier();
    const noms = (await readdir(base).catch(() => [] as string[]))
      .filter((n) => NOM_VALIDE.test(n))
      .sort();
    const logs = [];
    for (const name of noms) {
      const s = await stat(path.join(base, name)).catch(() => null);
      if (!s?.isFile()) continue;
      const debut = Math.max(0, s.size - LIMITE);
      let contents = '';
      if (s.size) {
        const h = await open(path.join(base, name), 'r');
        try {
          const buf = Buffer.alloc(s.size - debut);
          await h.read(buf, 0, buf.length, debut);
          contents = buf.toString('utf8');
          if (debut > 0) contents = contents.slice(contents.indexOf('\n') + 1);
        } finally {
          await h.close();
        }
      }
      logs.push({
        name,
        size: s.size,
        sizeLabel: taille(s.size),
        updatedAt: s.mtime.toISOString(),
        truncated: debut > 0,
        warning: s.size >= LIMITE ? `This log is ${taille(s.size)}: only its last ${taille(LIMITE)} are shown.` : '',
        contents,
      });
    }
    return { directory: base, logs };
  }

  @Get('/:name/download')
  async download(@GetOrgFromRequest() org: Organization, @Param('name') name: string, @Res() res: Response) {
    this.assertAdmin(org as any);
    const { f, s } = await this.chemin(name);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Length', String(s.size));
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(f)}"`);
    createReadStream(f).pipe(res);
  }

  @Delete('/:name')
  async clear(@GetOrgFromRequest() org: Organization, @Param('name') name: string) {
    this.assertAdmin(org as any);
    const { f } = await this.chemin(name);
    // On VIDE le fichier sans le supprimer : pm2 l a ouvert en ajout et continue d y ecrire, depuis le debut.
    await truncate(f, 0);
    return { ok: true, name: path.basename(f) };
  }
}
