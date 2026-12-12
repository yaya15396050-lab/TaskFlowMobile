import type { Frequence } from './types.ts';

/** Les dates sont manipulées en AAAA-MM-JJ, calculées en UTC pour éviter les décalages de fuseau. */

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function aujourdhui(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function estDateValide(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = parseISO(iso);
  return !Number.isNaN(d.getTime()) && toISO(d) === iso;
}

function ajouterMois(date: Date, mois: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + mois;
  const jour = date.getUTCDate();
  // Dernier jour du mois cible, pour gérer les 29/30/31.
  const dernierJour = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(jour, dernierJour)));
}

/** Date d'échéance du tour n (0 = date de début). */
export function echeanceDuTour(dateDebut: string, frequence: Frequence, tour: number): string {
  const debut = parseISO(dateDebut);
  switch (frequence) {
    case 'hebdomadaire':
      return toISO(new Date(debut.getTime() + tour * 7 * 86400000));
    case 'bimensuelle':
      return toISO(new Date(debut.getTime() + tour * 14 * 86400000));
    case 'mensuelle':
      return toISO(ajouterMois(debut, tour));
  }
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function formatDate(iso: string): string {
  const d = parseISO(iso);
  return `${d.getUTCDate()} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const LIBELLES_FREQUENCE: Record<Frequence, string> = {
  hebdomadaire: 'Chaque semaine',
  bimensuelle: 'Toutes les 2 semaines',
  mensuelle: 'Chaque mois',
};
