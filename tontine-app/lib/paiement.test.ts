import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dernierMoyen,
  lienSms,
  lienWhatsApp,
  messageRecu,
  messageRelance,
  numeroInternational,
  toursImpayesDe,
} from './paiement.ts';
import type { Tontine } from './types.ts';

const t: Tontine = {
  id: 't',
  nom: 'Les amies',
  montantCotisation: 25000,
  frequence: 'mensuelle',
  dateDebut: '2026-10-05',
  penaliteRetard: 2000,
  devise: 'FCFA',
  membres: [
    { id: 'a', nom: 'Awa Koné', telephone: '07 01 02 03 04' },
    { id: 'b', nom: 'Mariam Traoré' },
    { id: 'c', nom: 'Fatou Diallo' },
  ],
  paiements: [
    { id: 'p1', membreId: 'a', tour: 0, montant: 25000, penalite: 0, date: '2026-10-04', moyen: 'wave', reference: 'TX123' },
    { id: 'p2', membreId: 'a', tour: 1, montant: 25000, penalite: 2000, date: '2026-11-10', moyen: 'orange_money' },
  ],
  toursVerses: [],
  rappelsActifs: false,
  creeLe: '2026-10-01',
  telephoneTresorier: '05 05 05 05 05',
  indicatif: '225',
};

test('numéros internationaux', () => {
  assert.equal(numeroInternational('07 01 02 03 04', '225'), '2250701020304');
  assert.equal(numeroInternational('+33 6 12 34 56 78', '225'), '33612345678');
  assert.equal(numeroInternational('0033612345678', '225'), '33612345678');
  assert.equal(numeroInternational('77 123 45 67', '221'), '221771234567');
  assert.equal(numeroInternational('06 12 34 56 78', '33'), '33612345678');
  assert.equal(numeroInternational('2250701020304', '225'), '2250701020304');
  assert.equal(numeroInternational('', '225'), null);
  assert.equal(numeroInternational(undefined), null);
});

test('liens WhatsApp et SMS encodés', () => {
  assert.equal(lienWhatsApp('2250701020304', 'Bonjour à tous'), 'https://wa.me/2250701020304?text=Bonjour%20%C3%A0%20tous');
  assert.equal(lienWhatsApp(null, 'x'), 'https://wa.me/?text=x');
  assert.equal(lienSms('2250701020304', 'a b'), 'sms:+2250701020304?&body=a%20b');
});

test('impayés d’un membre et message de relance', () => {
  const today = '2026-12-12';
  assert.deepEqual(toursImpayesDe(t, 'b', today), [0, 1, 2]);
  assert.deepEqual(toursImpayesDe(t, 'a', today), [2]);
  const msg = messageRelance(t, t.membres[1], [0, 1], today);
  assert.match(msg, /^Bonjour Mariam,/);
  assert.match(msg, /Tour 1 \(échéance 5 oct\. 2026\) : 27 000 FCFA dont 2 000 FCFA de pénalité/);
  assert.match(msg, /Total à régler : 54 000 FCFA/);
  assert.match(msg, /05 05 05 05 05/);
});

test('reçu de paiement', () => {
  const recu = messageRecu(t, t.membres[0], t.paiements[1]);
  assert.match(recu, /Tour 2 \(bénéficiaire : Mariam Traoré\)/);
  assert.match(recu, /Total reçu : 27 000 FCFA/);
  assert.match(recu, /par Orange Money/);
  assert.match(messageRecu(t, t.membres[0], t.paiements[0]), /Référence : TX123/);
});

test('dernier moyen utilisé', () => {
  assert.equal(dernierMoyen(t, 'a'), 'orange_money');
  assert.equal(dernierMoyen(t, 'b'), undefined);
});

test('message pour le groupe', async () => {
  const { messageGroupe } = await import('./paiement.ts');
  const msg = messageGroupe(t, 1, '2026-12-12');
  assert.match(msg, /tour 2/);
  assert.match(msg, /Ont cotisé \(1\/3\) : Awa Koné/);
  assert.match(msg, /En attente : Mariam Traoré, Fatou Diallo/);
  assert.match(msg, /dépassée depuis le 5 nov\. 2026/);
});
