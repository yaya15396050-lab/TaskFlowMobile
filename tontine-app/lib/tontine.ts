import { aujourdhui, echeanceDuTour } from './dates.ts';
import type { Membre, Paiement, StatutCotisation, Tontine } from './types.ts';

/** Nombre de tours d'un cycle : un tour par membre. */
export function nombreDeTours(t: Tontine): number {
  return t.membres.length;
}

export function echeance(t: Tontine, tour: number): string {
  return echeanceDuTour(t.dateDebut, t.frequence, tour);
}

export function beneficiaire(t: Tontine, tour: number): Membre | undefined {
  return t.membres[tour];
}

/** Cagnotte d'un tour : tous les membres cotisent, y compris le bénéficiaire. */
export function cagnotteDuTour(t: Tontine): number {
  return t.montantCotisation * t.membres.length;
}

export function paiementDe(t: Tontine, membreId: string, tour: number): Paiement | undefined {
  return t.paiements.find((p) => p.membreId === membreId && p.tour === tour);
}

export function statutCotisation(
  t: Tontine,
  membreId: string,
  tour: number,
  today: string = aujourdhui(),
): StatutCotisation {
  if (paiementDe(t, membreId, tour)) return 'paye';
  return echeance(t, tour) < today ? 'en_retard' : 'a_venir';
}

/** Pénalité due si la cotisation est payée à la date indiquée. */
export function penalitePour(t: Tontine, tour: number, datePaiement: string): number {
  return datePaiement > echeance(t, tour) ? t.penaliteRetard : 0;
}

/** Montant encaissé sur un tour (cotisations, hors pénalités). */
export function collecteDuTour(t: Tontine, tour: number): number {
  return t.paiements.filter((p) => p.tour === tour).reduce((s, p) => s + p.montant, 0);
}

export function payeursDuTour(t: Tontine, tour: number): number {
  return t.paiements.filter((p) => p.tour === tour).length;
}

/**
 * Tour en cours : le premier tour dont la cagnotte n'a pas encore été versée.
 * Retourne null quand le cycle est terminé.
 */
export function tourEnCours(t: Tontine): number | null {
  for (let i = 0; i < nombreDeTours(t); i++) {
    if (!t.toursVerses.includes(i)) return i;
  }
  return null;
}

export function estTerminee(t: Tontine): boolean {
  return nombreDeTours(t) > 0 && tourEnCours(t) === null;
}

export interface Impaye {
  membre: Membre;
  tour: number;
  echeance: string;
  montant: number;
  penalite: number;
}

/** Cotisations échues et non payées, triées par échéance. */
export function impayes(t: Tontine, today: string = aujourdhui()): Impaye[] {
  const liste: Impaye[] = [];
  for (let tour = 0; tour < nombreDeTours(t); tour++) {
    const ech = echeance(t, tour);
    if (ech >= today) break;
    for (const membre of t.membres) {
      if (!paiementDe(t, membre.id, tour)) {
        liste.push({ membre, tour, echeance: ech, montant: t.montantCotisation, penalite: t.penaliteRetard });
      }
    }
  }
  return liste;
}

export interface Statistiques {
  totalCollecte: number;
  totalPenalites: number;
  totalVerse: number;
  totalImpaye: number;
  nombreImpayes: number;
  prochaineEcheance: string | null;
  prochainBeneficiaire: Membre | null;
  progression: number;
}

export function statistiques(t: Tontine, today: string = aujourdhui()): Statistiques {
  const listeImpayes = impayes(t, today);
  const enCours = tourEnCours(t);
  const n = nombreDeTours(t);
  return {
    totalCollecte: t.paiements.reduce((s, p) => s + p.montant, 0),
    totalPenalites: t.paiements.reduce((s, p) => s + p.penalite, 0),
    totalVerse: t.toursVerses.length * cagnotteDuTour(t),
    totalImpaye: listeImpayes.reduce((s, i) => s + i.montant + i.penalite, 0),
    nombreImpayes: listeImpayes.length,
    prochaineEcheance: enCours === null ? null : echeance(t, enCours),
    prochainBeneficiaire: enCours === null ? null : (beneficiaire(t, enCours) ?? null),
    progression: n === 0 ? 0 : t.toursVerses.length / n,
  };
}

/** Prochaines échéances à venir (pour les rappels). */
export function echeancesFutures(t: Tontine, today: string = aujourdhui()): { tour: number; date: string }[] {
  const res: { tour: number; date: string }[] = [];
  for (let tour = 0; tour < nombreDeTours(t); tour++) {
    const date = echeance(t, tour);
    if (date >= today && !t.toursVerses.includes(tour)) res.push({ tour, date });
  }
  return res;
}

export function formatMontant(montant: number, devise: string): string {
  const entier = Math.round(montant).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${entier} ${devise}`;
}

/**
 * Échange les places de passage i et j. Refusé (null) si l'un des deux tours a déjà
 * été versé : le bénéficiaire d'une cagnotte remise ne peut plus changer.
 * Les cotisations restent liées au tour, donc rien d'autre n'est à recalculer.
 */
export function echangerOrdre(t: Tontine, i: number, j: number): Tontine | null {
  const n = nombreDeTours(t);
  if (i === j || i < 0 || j < 0 || i >= n || j >= n) return null;
  if (t.toursVerses.includes(i) || t.toursVerses.includes(j)) return null;
  const membres = [...t.membres];
  [membres[i], membres[j]] = [membres[j], membres[i]];
  return { ...t, membres };
}
