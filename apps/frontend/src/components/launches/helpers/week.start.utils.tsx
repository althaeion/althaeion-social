// ALTHAEION (18/12) — premier jour de la semaine au choix, comme le reglage « Week starts on » de Mixpost
// (src/Settings.php week_starts_on, AGPL-3.0-or-later). 1 = lundi (par defaut, comme avant), 0 = dimanche.
import type { Dayjs } from 'dayjs';

export const premierJourSemaine = (): 0 | 1 => {
  try {
    return localStorage.getItem('weekStart') === '0' ? 0 : 1;
  } catch {
    return 1; // rendu serveur : pas de localStorage
  }
};

export const debutSemaine = (d: Dayjs) =>
  d.subtract((d.day() - premierJourSemaine() + 7) % 7, 'day').startOf('day');

export const finSemaine = (d: Dayjs) => debutSemaine(d).add(6, 'day').endOf('day');
