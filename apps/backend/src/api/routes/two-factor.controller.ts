// ALTHAEION (19/12) — reglage de la double authentification, porte de Mixpost (TwoFactorAuthController.php, AGPL-3.0).
// Activer = un secret neuf + son QR code ; confirmer = un premier code juste, qui rend 8 codes de secours (montres UNE fois) ;
// desactiver et regenerer les codes demandent un code valide (de l appli ou de secours).
import { Body, Controller, Get, HttpException, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import {
  actif2fa,
  commencer2fa,
  confirmer2fa,
  desactiver2fa,
  etat2fa,
  noterEchec,
  regenerer2fa,
  tropDEssais,
  verifier2fa,
} from '@gitroom/nestjs-libraries/services/two.factor';

// qrcode est dans le pnpm-lock (installe a plat : node-linker=hoisted) mais sans types : signature declaree ici.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { toDataURL } = require('qrcode') as { toDataURL: (texte: string, options?: Record<string, unknown>) => Promise<string> };

@ApiTags('User')
@Controller('/two-factor')
export class TwoFactorController {
  private async exigerCode(user: User, code?: string) {
    const cle = 'reglage:' + user.id;
    if (tropDEssais(cle)) throw new HttpException('Too many attempts: wait a minute and try again', 429);
    if (!(await verifier2fa(user.id, String(code || '')))) {
      noterEchec(cle);
      throw new HttpException('This code is not valid', 400);
    }
  }

  @Get('/')
  status(@GetUserFromRequest() user: User) {
    return etat2fa(user.id);
  }

  @Post('/enable')
  async enable(@GetUserFromRequest() user: User) {
    if (await actif2fa(user.id)) throw new HttpException('Two-factor authentication is already on', 400);
    const { secret, otpauth } = await commencer2fa(user.id, user.email);
    return { secret, otpauth, qr: await toDataURL(otpauth, { margin: 1, width: 220 }) };
  }

  @Post('/confirm')
  async confirm(@GetUserFromRequest() user: User, @Body() body: { code?: string }) {
    const cle = 'reglage:' + user.id;
    if (tropDEssais(cle)) throw new HttpException('Too many attempts: wait a minute and try again', 429);
    const r = await confirmer2fa(user.id, String(body?.code || ''));
    if (!r.ok) {
      noterEchec(cle);
      throw new HttpException(r.error, 400);
    }
    return { enabled: true, recoveryCodes: r.recoveryCodes };
  }

  @Post('/disable')
  async disable(@GetUserFromRequest() user: User, @Body() body: { code?: string }) {
    if (!(await actif2fa(user.id))) {
      await desactiver2fa(user.id); // une mise en place jamais confirmee
      return { enabled: false };
    }
    await this.exigerCode(user, body?.code);
    await desactiver2fa(user.id);
    return { enabled: false };
  }

  @Post('/recovery-codes')
  async recovery(@GetUserFromRequest() user: User, @Body() body: { code?: string }) {
    if (!(await actif2fa(user.id))) throw new HttpException('Two-factor authentication is off', 400);
    await this.exigerCode(user, body?.code);
    return { recoveryCodes: await regenerer2fa(user.id) };
  }
}
