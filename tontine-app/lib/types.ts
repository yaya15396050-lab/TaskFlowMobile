export type Frequence = 'hebdomadaire' | 'bimensuelle' | 'mensuelle';

export interface Membre {
  id: string;
  nom: string;
  telephone?: string;
}

export interface Paiement {
  id: string;
  membreId: string;
  /** Index du tour (0 = premier tour). */
  tour: number;
  montant: number;
  /** Pénalité de retard appliquée à ce paiement (0 si à l'heure). */
  penalite: number;
  /** Date du paiement, format AAAA-MM-JJ. */
  date: string;
}

export interface Tontine {
  id: string;
  nom: string;
  /** Montant que chaque membre verse à chaque tour. */
  montantCotisation: number;
  frequence: Frequence;
  /** Date de la première échéance, format AAAA-MM-JJ. */
  dateDebut: string;
  /** Pénalité fixe ajoutée à une cotisation payée après l'échéance. */
  penaliteRetard: number;
  devise: string;
  /** L'ordre du tableau est l'ordre de passage des bénéficiaires. */
  membres: Membre[];
  paiements: Paiement[];
  /** Tours dont la cagnotte a été remise au bénéficiaire. */
  toursVerses: number[];
  rappelsActifs: boolean;
  creeLe: string;
}

export type StatutCotisation = 'paye' | 'en_retard' | 'a_venir';
