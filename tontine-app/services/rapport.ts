import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { aujourdhui, formatDate, LIBELLES_FREQUENCE } from '@/lib/dates';
import {
  beneficiaire,
  cagnotteDuTour,
  collecteDuTour,
  echeance,
  formatMontant,
  impayes,
  nombreDeTours,
  paiementDe,
  statistiques,
} from '@/lib/tontine';
import { libelleMoyen, MOYENS } from '@/lib/paiement';
import type { Tontine } from '@/lib/types';

const echapper = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function genererHtmlRapport(t: Tontine): string {
  const today = aujourdhui();
  const s = statistiques(t, today);
  const m = (v: number) => formatMontant(v, t.devise);
  const n = nombreDeTours(t);

  const entetesTours = Array.from({ length: n }, (_, i) => `<th>T${i + 1}</th>`).join('');
  const lignesMembres = t.membres
    .map((membre) => {
      const cellules = Array.from({ length: n }, (_, tour) => {
        const p = paiementDe(t, membre.id, tour);
        if (p) return `<td class="ok">${p.penalite > 0 ? '✓ +pén.' : '✓'}</td>`;
        return echeance(t, tour) < today ? '<td class="ko">✗</td>' : '<td class="na">·</td>';
      }).join('');
      return `<tr><td class="nom">${echapper(membre.nom)}</td>${cellules}</tr>`;
    })
    .join('');

  const lignesTours = Array.from({ length: n }, (_, tour) => {
    const verse = t.toursVerses.includes(tour);
    return `<tr>
      <td>${tour + 1}</td>
      <td>${formatDate(echeance(t, tour))}</td>
      <td>${echapper(beneficiaire(t, tour)?.nom ?? '—')}</td>
      <td class="num">${m(collecteDuTour(t, tour))} / ${m(cagnotteDuTour(t))}</td>
      <td>${verse ? 'Versée' : 'Non versée'}</td>
    </tr>`;
  }).join('');

  const nomDe = (id: string) => t.membres.find((x) => x.id === id)?.nom ?? '—';
  const lignesPaiements = [...t.paiements]
    .sort((a, b) => a.tour - b.tour || a.date.localeCompare(b.date))
    .map((p) => `<tr><td>Tour ${p.tour + 1}</td><td>${echapper(nomDe(p.membreId))}</td><td>${formatDate(p.date)}</td><td>${libelleMoyen(p.moyen)}</td><td>${echapper(p.reference ?? '')}</td><td class="num">${m(p.montant + p.penalite)}</td></tr>`)
    .join('');
  const parMoyen = MOYENS.map((mo) => ({
    libelle: mo.libelle,
    total: t.paiements.filter((p) => p.moyen === mo.valeur).reduce((sum, p) => sum + p.montant + p.penalite, 0),
  }))
    .concat([{ libelle: 'Non précisé', total: t.paiements.filter((p) => !p.moyen).reduce((sum, p) => sum + p.montant + p.penalite, 0) }])
    .filter((x) => x.total > 0)
    .map((x) => `<div class="kpi">${x.libelle}<b>${m(x.total)}</b></div>`)
    .join('');

  const lignesImpayes = impayes(t, today)
    .map((i) => `<tr><td>${echapper(i.membre.nom)}</td><td>Tour ${i.tour + 1}</td><td>${formatDate(i.echeance)}</td><td class="num">${m(i.montant + i.penalite)}</td></tr>`)
    .join('');

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8" />
<style>
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1f2937; padding: 24px; font-size: 12px; }
  h1 { color: #0f766e; margin: 0 0 4px; font-size: 22px; }
  h2 { font-size: 15px; margin: 24px 0 8px; color: #0f766e; }
  .meta { color: #6b7280; margin-bottom: 16px; }
  .kpis { display: flex; gap: 12px; flex-wrap: wrap; }
  .kpi { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 14px; min-width: 130px; }
  .kpi b { display: block; font-size: 15px; margin-top: 2px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #e5e7eb; padding: 5px 7px; text-align: left; }
  th { background: #f0fdfa; }
  td.num { text-align: right; white-space: nowrap; }
  td.ok { color: #15803d; text-align: center; } td.ko { color: #b91c1c; text-align: center; font-weight: bold; } td.na { color: #9ca3af; text-align: center; }
  td.nom { white-space: nowrap; }
</style></head><body>
  <h1>${echapper(t.nom)}</h1>
  <div class="meta">${t.telephoneTresorier ? `Trésorier : ${echapper(t.telephoneTresorier)} · ` : ''}Relevé du ${formatDate(today)} · ${t.membres.length} membres · ${m(t.montantCotisation)} ${LIBELLES_FREQUENCE[t.frequence].toLowerCase()} · début le ${formatDate(t.dateDebut)}</div>
  <div class="kpis">
    <div class="kpi">Collecté<b>${m(s.totalCollecte)}</b></div>
    <div class="kpi">Versé aux bénéficiaires<b>${m(s.totalVerse)}</b></div>
    <div class="kpi">Pénalités encaissées<b>${m(s.totalPenalites)}</b></div>
    <div class="kpi">Impayés (avec pénalités)<b>${m(s.totalImpaye)}</b></div>
  </div>
  <h2>Calendrier des tours</h2>
  <table><tr><th>Tour</th><th>Échéance</th><th>Bénéficiaire</th><th>Collecté</th><th>Cagnotte</th></tr>${lignesTours}</table>
  <h2>Cotisations par membre</h2>
  <table><tr><th>Membre</th>${entetesTours}</tr>${lignesMembres}</table>
  <h2>Paiements reçus</h2>
  ${parMoyen ? `<div class="kpis">${parMoyen}</div><br/>` : ''}
  ${lignesPaiements ? `<table><tr><th>Tour</th><th>Membre</th><th>Date</th><th>Moyen</th><th>Référence</th><th>Montant</th></tr>${lignesPaiements}</table>` : '<p>Aucun paiement enregistré.</p>'}
  <h2>Impayés</h2>
  ${lignesImpayes ? `<table><tr><th>Membre</th><th>Tour</th><th>Échéance</th><th>Dû</th></tr>${lignesImpayes}</table>` : '<p>Aucun impayé.</p>'}
</body></html>`;
}

export async function partagerRapport(t: Tontine): Promise<void> {
  const html = genererHtmlRapport(t);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Relevé ${t.nom}`, UTI: 'com.adobe.pdf' });
  } else {
    await Print.printAsync({ uri });
  }
}
