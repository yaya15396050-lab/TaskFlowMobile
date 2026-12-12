import { formatDate } from './dates.ts';
import { echeance, formatMontant, paiementDe } from './tontine.ts';
import type { Membre, MoyenPaiement, Paiement, Tontine } from './types.ts';

export const MOYENS: { valeur: MoyenPaiement; libelle: string; couleur: string }[] = [
  { valeur: 'especes', libelle: 'Espèces', couleur: '#4b5563' },
  { valeur: 'orange_money', libelle: 'Orange Money', couleur: '#ea580c' },
  { valeur: 'wave', libelle: 'Wave', couleur: '#0284c7' },
  { valeur: 'mtn_momo', libelle: 'MTN MoMo', couleur: '#ca8a04' },
  { valeur: 'moov_money', libelle: 'Moov Money', couleur: '#1d4ed8' },
  { valeur: 'autre', libelle: 'Autre', couleur: '#6b7280' },
];

export function libelleMoyen(moyen?: MoyenPaiement): string {
  return MOYENS.find((m) => m.valeur === moyen)?.libelle ?? 'Non précisé';
}

export const INDICATIF_PAR_DEFAUT = '225';

/** Pays où le 0 initial fait partie du numéro international (Côte d'Ivoire depuis 2021). */
const PAYS_GARDANT_LE_ZERO = ['225'];

/**
 * Numéro au format international sans « + » (ex. 2250701020304), pour WhatsApp et SMS.
 * Un numéro saisi avec + ou 00 est gardé tel quel ; sinon on ajoute l'indicatif.
 */
export function numeroInternational(telephone: string | undefined, indicatif = INDICATIF_PAR_DEFAUT): string | null {
  if (!telephone) return null;
  const brut = telephone.trim();
  let chiffres = brut.replace(/\D/g, '');
  if (!chiffres) return null;
  if (brut.startsWith('+')) return chiffres;
  if (chiffres.startsWith('00')) return chiffres.slice(2);
  const ind = (indicatif || INDICATIF_PAR_DEFAUT).replace(/\D/g, '');
  if (chiffres.startsWith(ind) && chiffres.length > ind.length + 8) return chiffres;
  if (!PAYS_GARDANT_LE_ZERO.includes(ind)) chiffres = chiffres.replace(/^0/, '');
  return ind + chiffres;
}

export function lienWhatsApp(numero: string | null, message: string): string {
  const texte = encodeURIComponent(message);
  return numero ? `https://wa.me/${numero}?text=${texte}` : `https://wa.me/?text=${texte}`;
}

/** « ?&body= » est compris à la fois par iOS et Android. */
export function lienSms(numero: string, message: string): string {
  return `sms:+${numero}?&body=${encodeURIComponent(message)}`;
}

function prenom(m: Membre): string {
  return m.nom.trim().split(/\s+/)[0] ?? m.nom;
}

/** Message de relance pour toutes les cotisations échues et impayées d'un membre (ou un tour donné). */
export function messageRelance(t: Tontine, membre: Membre, tours: number[], today: string): string {
  const m = (v: number) => formatMontant(v, t.devise);
  const lignes = tours.map((tour) => {
    const ech = echeance(t, tour);
    const penalite = ech < today ? t.penaliteRetard : 0;
    return `• Tour ${tour + 1} (échéance ${formatDate(ech)}) : ${m(t.montantCotisation + penalite)}${penalite > 0 ? ` dont ${m(penalite)} de pénalité` : ''}`;
  });
  const total = tours.reduce((s, tour) => s + t.montantCotisation + (echeance(t, tour) < today ? t.penaliteRetard : 0), 0);
  const envoi = t.telephoneTresorier
    ? `\n\nVous pouvez envoyer votre cotisation au ${t.telephoneTresorier} (Mobile Money) ou la remettre en espèces au trésorier.`
    : '';
  const recap = tours.length > 1 ? `\n\nTotal à régler : ${m(total)}.` : '';
  return `Bonjour ${prenom(membre)},\n\nPetit rappel pour la tontine « ${t.nom} » :\n${lignes.join('\n')}${recap}${envoi}\n\nMerci !`;
}

export function messageRecu(t: Tontine, membre: Membre, p: Paiement): string {
  const m = (v: number) => formatMontant(v, t.devise);
  const benef = t.membres[p.tour]?.nom;
  const lignes = [
    `Reçu de cotisation — tontine « ${t.nom} »`,
    '',
    `Membre : ${membre.nom}`,
    `Tour ${p.tour + 1}${benef ? ` (bénéficiaire : ${benef})` : ''}`,
    `Montant : ${m(p.montant)}`,
  ];
  if (p.penalite > 0) lignes.push(`Pénalité de retard : ${m(p.penalite)}`, `Total reçu : ${m(p.montant + p.penalite)}`);
  lignes.push(`Payé le ${formatDate(p.date)} par ${libelleMoyen(p.moyen)}`);
  if (p.reference) lignes.push(`Référence : ${p.reference}`);
  lignes.push('', 'Merci !');
  return lignes.join('\n');
}

/** Tours échus et non payés par un membre. */
export function toursImpayesDe(t: Tontine, membreId: string, today: string): number[] {
  const res: number[] = [];
  for (let tour = 0; tour < t.membres.length; tour++) {
    if (echeance(t, tour) >= today) break;
    if (!paiementDe(t, membreId, tour)) res.push(tour);
  }
  return res;
}

/** Dernier moyen utilisé par le membre : proposé par défaut au paiement suivant. */
export function dernierMoyen(t: Tontine, membreId: string): MoyenPaiement | undefined {
  const siens = t.paiements.filter((p) => p.membreId === membreId && p.moyen);
  return siens.length ? siens[siens.length - 1].moyen : undefined;
}

/** Message pour le groupe WhatsApp de la tontine : état des cotisations d'un tour. */
export function messageGroupe(t: Tontine, tour: number, today: string): string {
  const ech = echeance(t, tour);
  const benef = t.membres[tour]?.nom ?? '—';
  const payes = t.membres.filter((m) => paiementDe(t, m.id, tour));
  const restants = t.membres.filter((m) => !paiementDe(t, m.id, tour));
  const enRetard = ech < today;
  const lignes = [
    `Tontine « ${t.nom} » — tour ${tour + 1}`,
    `Bénéficiaire : ${benef} · échéance ${enRetard ? 'dépassée depuis le' : 'le'} ${formatDate(ech)}`,
    `Cotisation : ${formatMontant(t.montantCotisation, t.devise)}`,
    '',
    `✅ Ont cotisé (${payes.length}/${t.membres.length}) : ${payes.map((m) => m.nom).join(', ') || 'personne pour l’instant'}`,
  ];
  if (restants.length) lignes.push(`⏳ En attente : ${restants.map((m) => m.nom).join(', ')}`);
  if (t.telephoneTresorier) lignes.push('', `Envoi Mobile Money au ${t.telephoneTresorier}, ou en espèces au trésorier.`);
  lignes.push('', 'Merci à tous !');
  return lignes.join('\n');
}
