import assert from 'node:assert/strict';
import { test } from 'node:test';
import { echeanceDuTour, estDateValide } from './dates.ts';
import {
  cagnotteDuTour,
  echangerOrdre,
  echeancesFutures,
  formatMontant,
  impayes,
  penalitePour,
  statistiques,
  statutCotisation,
  tourEnCours,
} from './tontine.ts';
import type { Tontine } from './types.ts';

function tontine(partiel: Partial<Tontine> = {}): Tontine {
  return {
    id: 't1',
    nom: 'Tontine test',
    montantCotisation: 10000,
    frequence: 'mensuelle',
    dateDebut: '2026-01-31',
    penaliteRetard: 1000,
    devise: 'FCFA',
    membres: [
      { id: 'a', nom: 'Awa' },
      { id: 'b', nom: 'Bakary' },
      { id: 'c', nom: 'Chantal' },
    ],
    paiements: [],
    toursVerses: [],
    rappelsActifs: false,
    creeLe: '2026-01-01',
    ...partiel,
  };
}

test('échéances mensuelles : fin de mois gérée', () => {
  assert.equal(echeanceDuTour('2026-01-31', 'mensuelle', 1), '2026-02-28');
  assert.equal(echeanceDuTour('2026-01-31', 'mensuelle', 2), '2026-03-31');
  assert.equal(echeanceDuTour('2026-11-15', 'mensuelle', 2), '2027-01-15');
});

test('échéances hebdomadaires et bimensuelles', () => {
  assert.equal(echeanceDuTour('2026-12-28', 'hebdomadaire', 1), '2027-01-04');
  assert.equal(echeanceDuTour('2026-03-01', 'bimensuelle', 2), '2026-03-29');
});

test('validation de date', () => {
  assert.ok(estDateValide('2026-02-28'));
  assert.ok(!estDateValide('2026-02-30'));
  assert.ok(!estDateValide('28/02/2026'));
});

test('cagnotte = cotisation × membres', () => {
  assert.equal(cagnotteDuTour(tontine()), 30000);
});

test('statut et pénalité de retard', () => {
  const t = tontine({ paiements: [{ id: 'p', membreId: 'a', tour: 0, montant: 10000, penalite: 0, date: '2026-01-30' }] });
  assert.equal(statutCotisation(t, 'a', 0, '2026-02-10'), 'paye');
  assert.equal(statutCotisation(t, 'b', 0, '2026-02-10'), 'en_retard');
  assert.equal(statutCotisation(t, 'b', 0, '2026-01-31'), 'a_venir');
  assert.equal(penalitePour(t, 0, '2026-01-31'), 0);
  assert.equal(penalitePour(t, 0, '2026-02-01'), 1000);
});

test('impayés et statistiques', () => {
  const t = tontine({
    paiements: [{ id: 'p', membreId: 'a', tour: 0, montant: 10000, penalite: 0, date: '2026-01-30' }],
  });
  const liste = impayes(t, '2026-03-01');
  // Tour 0 : b et c impayés ; tour 1 (28 fév.) : a, b, c ; tour 2 pas encore échu.
  assert.equal(liste.length, 5);
  const s = statistiques(t, '2026-03-01');
  assert.equal(s.totalCollecte, 10000);
  assert.equal(s.totalImpaye, 5 * 11000);
  assert.equal(s.prochainBeneficiaire?.nom, 'Awa');
});

test('tour en cours avance avec les versements', () => {
  assert.equal(tourEnCours(tontine({ toursVerses: [0] })), 1);
  assert.equal(tourEnCours(tontine({ toursVerses: [0, 1, 2] })), null);
  const futures = echeancesFutures(tontine({ toursVerses: [0] }), '2026-02-01');
  assert.deepEqual(futures.map((f) => f.tour), [1, 2]);
});

test('format des montants', () => {
  assert.equal(formatMontant(1250000, 'FCFA'), '1 250 000 FCFA');
});

test("changement d'ordre : interdit sur un tour déjà versé", () => {
  const t = tontine({ toursVerses: [0] });
  assert.equal(echangerOrdre(t, 0, 1), null);
  assert.equal(echangerOrdre(t, 2, 3), null);
  const r = echangerOrdre(t, 1, 2);
  assert.deepEqual(r?.membres.map((m) => m.id), ['a', 'c', 'b']);
  assert.deepEqual(t.membres.map((m) => m.id), ['a', 'b', 'c']);
});
