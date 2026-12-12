export type Frequence = 'hebdomadaire' | 'bimensuelle' | 'mensuelle';

export type MoyenPaiement = 'especes' | 'orange_money' | 'mtn_momo' | 'moov_money' | 'wave' | 'autre';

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
  /** Absent sur les paiements enregistrés avant l'ajout de ce champ. */
  moyen?: MoyenPaiement;
  /** Référence de la transaction Mobile Money, si fournie. */
  reference?: string;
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
  /** Numéro sur lequel les membres envoient leurs cotisations (trésorier). */
  telephoneTresorier?: string;
  /** Indicatif pays sans « + », utilisé pour les numéros locaux (ex. 225). */
  indicatif?: string;
}

export type StatutCotisation = 'paye' | 'en_retard' | 'a_venir';
