// ALTHAEION (19/12) — page « Services », portee de Mixpost (ServicesController.php, AGPL-3.0) vers Postiz.
// Les cles des applications de chaque reseau se saisissent ici ; elles valent pour TOUTE l instance (comme dans Mixpost),
// donc seul l administrateur de l unique espace de travail (ou le super-administrateur) peut les changer.
// Jamais une valeur secrete ne repart vers le navigateur : seulement « posee / d ou elle vient ».
import { Body, Controller, Get, HttpException, Param, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization, User } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import {
  SERVICES,
  appliquerServices,
  prismaServices,
  valeurOrigine,
} from '@gitroom/nestjs-libraries/services/services.overrides';

const MAX = 4000;

@ApiTags('System')
@Controller('/system/services')
export class SystemServicesController {
  private async assertAdmin(org: Organization & { users?: any[] }, user: User) {
    if (user?.isSuperAdmin) return;
    const role = org?.users?.[0]?.role || org?.users?.[0]?.users?.role;
    if (!['ADMIN', 'SUPERADMIN'].includes(role)) {
      throw new HttpException('Only the workspace admin can manage services', 403);
    }
    const espaces = await (prismaServices() as any).organization.count();
    if (espaces > 1) {
      throw new HttpException('Services apply to the whole server: only the super admin can change them here', 403);
    }
  }

  private async etat() {
    const saisies = await appliquerServices();
    return SERVICES.map((s) => {
      const fields = s.fields.map((f) => {
        const saisie = !!saisies[f.env];
        const origine = !!valeurOrigine(f.env);
        const visible = !f.secret && (saisie || origine) ? String(process.env[f.env] || '') : '';
        return {
          env: f.env,
          label: f.label,
          secret: f.secret,
          source: saisie ? 'app' : origine ? 'config' : 'none',
          optional: !!f.optional,
          value: visible,
        };
      });
      // Un champ facultatif (le nom du robot Telegram, lu depuis sa cle) ne compte pas pour « pret ».
      const sources = fields.filter((f) => !f.optional).map((f) => f.source);
      return {
        id: s.id,
        name: s.name,
        docs: s.docs,
        status: sources.every((x) => x !== 'none') ? 'ready' : sources.some((x) => x !== 'none') ? 'partial' : 'missing',
        fields,
      };
    });
  }

  // Le nom du robot Telegram pour la fenetre de connexion (« Please add @robot ») : la page Services peut changer la cle
  // a tout moment, l interface ne peut donc plus le lire une fois pour toutes. Ouvert a tout utilisateur connecte (non secret).
  private nomRobot: { cle: string; nom: string } = { cle: '', nom: '' };

  @Get('/telegram-bot')
  async telegramBot() {
    if (process.env.TELEGRAM_BOT_NAME) return { name: process.env.TELEGRAM_BOT_NAME.replace(/^@/, '') };
    const cle = process.env.TELEGRAM_TOKEN || '';
    if (!cle) return { name: '' };
    if (this.nomRobot.cle !== cle) {
      try {
        const r = await fetch(`https://api.telegram.org/bot${cle}/getMe`, { signal: AbortSignal.timeout(10_000) });
        const j: any = await r.json();
        this.nomRobot = { cle, nom: j?.ok ? String(j.result?.username || '') : '' };
      } catch {
        return { name: '' };
      }
    }
    return { name: this.nomRobot.nom };
  }

  @Get('/')
  async list(@GetOrgFromRequest() org: Organization, @GetUserFromRequest() user: User) {
    await this.assertAdmin(org as any, user);
    return { services: await this.etat() };
  }

  // body.values : { ENV: "nouvelle valeur" } ; une valeur vide = ne pas changer ; body.clear : [ENV…] = revenir a la configuration.
  @Put('/:id')
  async save(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Param('id') id: string,
    @Body() body: { values?: Record<string, string>; clear?: string[] }
  ) {
    await this.assertAdmin(org as any, user);
    const service = SERVICES.find((s) => s.id === id);
    if (!service) throw new HttpException('Unknown service', 404);
    const permis = new Set(service.fields.map((f) => f.env));
    const db = prismaServices() as any;

    for (const env of Array.isArray(body?.clear) ? body.clear : []) {
      if (!permis.has(env)) throw new HttpException(`Unknown field ${env}`, 400);
      await db.serviceSetting.deleteMany({ where: { name: env } });
    }
    for (const [env, brut] of Object.entries(body?.values || {})) {
      if (!permis.has(env)) throw new HttpException(`Unknown field ${env}`, 400);
      const v = String(brut ?? '').trim();
      if (!v) continue;
      if (v.length > MAX || /[\r\n]/.test(v)) throw new HttpException(`${env}: invalid value`, 400);
      if (env === 'MASTODON_URL' && !/^https:\/\/[^\s/]+/i.test(v)) {
        throw new HttpException('Server address must start with https://', 400);
      }
      const value = AuthService.fixedEncryption(v);
      await db.serviceSetting.upsert({ where: { name: env }, create: { name: env, value }, update: { value } });
    }
    return { services: await this.etat() };
  }
}
