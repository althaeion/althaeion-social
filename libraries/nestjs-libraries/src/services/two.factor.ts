// ALTHAEION (19/12) — double authentification, portee de Mixpost (github.com/inovector/mixpost, AGPL-3.0 :
// TwoFactorAuthController.php, TwoFactorLoginController.php, Concerns/TwoFactorAuthenticatable). Comme Mixpost :
// code a 6 chiffres d une appli d authentification (TOTP, RFC 6238, 30 s, SHA-1), 8 codes de secours a usage unique,
// 6 essais par minute au plus. Rien n est active par defaut ; le secret est chiffre et range HORS de la table User
// (Postiz signe l utilisateur ENTIER dans son jeton de session : le secret n y doit pas entrer).
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { prismaServices } from '@gitroom/nestjs-libraries/services/services.overrides';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32(buf: Buffer) {
  let bits = 0;
  let val = 0;
  let out = '';
  for (const b of buf) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}

export function debase32(s: string) {
  const propre = s.replace(/=+$/, '').replace(/\s+/g, '').toUpperCase();
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of propre) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('bad base32');
    val = (val << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function totp(secret: string, quand = Date.now(), pas = 30) {
  const compteur = Math.floor(quand / 1000 / pas);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(compteur));
  const h = createHmac('sha1', debase32(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

const egal = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Une periode avant et apres, pour une horloge de telephone un peu decalee (comme Mixpost / Google2FA).
export function codeValide(secret: string, code: string, quand = Date.now()) {
  const c = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(c)) return false;
  return [-1, 0, 1].some((d) => egal(totp(secret, quand + d * 30_000), c));
}

const hacher = (code: string) => createHash('sha256').update(code.trim().toLowerCase()).digest('hex');

export function nouveauxCodesSecours() {
  return Array.from({ length: 8 }, () => {
    const h = randomBytes(5).toString('hex');
    return `${h.slice(0, 5)}-${h.slice(5)}`;
  });
}

const db = () => prismaServices() as any;

export async function etat2fa(userId: string) {
  const r = await db().twoFactor.findUnique({ where: { userId } }).catch((): null => null);
  return { enabled: !!r?.confirmedAt, pending: !!r && !r.confirmedAt, codesLeft: r?.recoveryCodes ? JSON.parse(r.recoveryCodes).length : 0 };
}

export async function commencer2fa(userId: string, email: string) {
  const secret = base32(randomBytes(20));
  await db().twoFactor.upsert({
    where: { userId },
    create: { userId, secret: AuthService.fixedEncryption(secret) },
    update: { secret: AuthService.fixedEncryption(secret), confirmedAt: null, recoveryCodes: null },
  });
  const libelle = encodeURIComponent(`Social Media:${email}`);
  return { secret, otpauth: `otpauth://totp/${libelle}?secret=${secret}&issuer=${encodeURIComponent('Social Media')}&digits=6&period=30` };
}

async function lire(userId: string) {
  const r = await db().twoFactor.findUnique({ where: { userId } }).catch((): null => null);
  if (!r) return null;
  return { ...r, secretClair: AuthService.fixedDecryption(r.secret) as string, codes: (r.recoveryCodes ? JSON.parse(r.recoveryCodes) : []) as string[] };
}

export async function confirmer2fa(userId: string, code: string) {
  const r = await lire(userId);
  if (!r) return { ok: false as const, error: 'Start the setup first' };
  if (!codeValide(r.secretClair, code)) return { ok: false as const, error: 'This code is not valid: check the time on your phone and try again' };
  const codes = nouveauxCodesSecours();
  await db().twoFactor.update({ where: { userId }, data: { confirmedAt: new Date(), recoveryCodes: JSON.stringify(codes.map(hacher)) } });
  return { ok: true as const, recoveryCodes: codes };
}

// Verifie un code de l appli OU un code de secours (qui est alors consomme).
export async function verifier2fa(userId: string, code: string) {
  const r = await lire(userId);
  if (!r?.confirmedAt) return true;
  if (codeValide(r.secretClair, code)) return true;
  const h = hacher(String(code || ''));
  const i = r.codes.findIndex((x: string) => egal(x, h));
  if (i < 0) return false;
  r.codes.splice(i, 1);
  await db().twoFactor.update({ where: { userId }, data: { recoveryCodes: JSON.stringify(r.codes) } });
  return true;
}

export async function actif2fa(userId: string) {
  const r = await db().twoFactor.findUnique({ where: { userId }, select: { confirmedAt: true } }).catch((): null => null);
  return !!r?.confirmedAt;
}

export async function desactiver2fa(userId: string) {
  await db().twoFactor.deleteMany({ where: { userId } });
}

export async function regenerer2fa(userId: string) {
  const codes = nouveauxCodesSecours();
  await db().twoFactor.update({ where: { userId }, data: { recoveryCodes: JSON.stringify(codes.map(hacher)) } });
  return codes;
}

// 6 essais rates par minute et par compte, comme Mixpost (throttle:6,1).
const essais = new Map<string, number[]>();
export function tropDEssais(cle: string) {
  const now = Date.now();
  const l = (essais.get(cle) || []).filter((t) => now - t < 60_000);
  essais.set(cle, l);
  return l.length >= 6;
}
export function noterEchec(cle: string) {
  const l = essais.get(cle) || [];
  l.push(Date.now());
  essais.set(cle, l);
}
