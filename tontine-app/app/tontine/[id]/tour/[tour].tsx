import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useConfirmation } from '@/components/confirmation';
import { FeuilleDetailPaiement, FeuilleEnvoi, FeuillePaiement } from '@/components/feuilles';
import { BadgeStatut, Bouton, BoutonIcone, Carte, EtatVide, Kpi, TitreSection } from '@/components/ui';
import { couleurs } from '@/constants/theme';
import { useTontines } from '@/context/TontinesContext';
import { aujourdhui, formatDate } from '@/lib/dates';
import {
  dernierMoyen,
  libelleMoyen,
  messageGroupe,
  messageRecu,
  messageRelance,
  MOYENS,
  numeroInternational,
} from '@/lib/paiement';
import {
  beneficiaire,
  cagnotteDuTour,
  collecteDuTour,
  echeance,
  formatMontant,
  paiementDe,
  payeursDuTour,
  penalitePour,
  statutCotisation,
} from '@/lib/tontine';
import type { Membre } from '@/lib/types';

interface Envoi {
  titre: string;
  message: string;
  numero: string | null;
  telephoneAffiche?: string;
}

/** Sur iOS, une fenêtre ne peut s'ouvrir qu'une fois la précédente refermée. */
const apresFermeture = (fn: () => void) => setTimeout(fn, Platform.OS === 'ios' ? 450 : 0);

export default function EcranTour() {
  const { id, tour: tourParam } = useLocalSearchParams<{ id: string; tour: string }>();
  const { obtenir, enregistrerPaiement, annulerPaiement, basculerVersement } = useTontines();
  const demander = useConfirmation();
  const [aPayer, setAPayer] = useState<Membre | null>(null);
  const [detail, setDetail] = useState<Membre | null>(null);
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const t = obtenir(id);
  const tour = Number(tourParam);

  if (!t || !Number.isInteger(tour) || tour < 0 || tour >= t.membres.length) {
    return <EtatVide icone="alert-circle-outline" titre="Tour introuvable" texte="Revenez à la tontine." />;
  }

  const today = aujourdhui();
  const ech = echeance(t, tour);
  const benef = beneficiaire(t, tour);
  const verse = t.toursVerses.includes(tour);
  const payeurs = payeursDuTour(t, tour);
  const complet = payeurs === t.membres.length;
  const penaliteSiPayeAujourdhui = penalitePour(t, tour, today);
  const m = (v: number) => formatMontant(v, t.devise);
  const penalitesTour = t.paiements.filter((p) => p.tour === tour).reduce((s, p) => s + p.penalite, 0);
  const paiementDetail = detail ? paiementDe(t, detail.id, tour) : undefined;

  const envoyerA = (membre: Membre, titre: string, message: string) =>
    setEnvoi({ titre, message, numero: numeroInternational(membre.telephone, t.indicatif), telephoneAffiche: membre.telephone });

  const relancer = (membre: Membre) =>
    envoyerA(membre, `Relancer ${membre.nom}`, messageRelance(t, membre, [tour], today));

  const verser = () => {
    if (verse) {
      demander({
        titre: 'Annuler le versement ?',
        message: `La cagnotte du tour ${tour + 1} sera marquée comme non versée.`,
        action: () => basculerVersement(t.id, tour),
      });
      return;
    }
    const message = complet
      ? `Confirmez la remise de ${m(cagnotteDuTour(t))} à ${benef?.nom}.`
      : `Attention : seulement ${payeurs} membre(s) sur ${t.membres.length} ont cotisé (${m(collecteDuTour(t, tour))} collectés). Confirmer la remise de la cagnotte à ${benef?.nom} ?`;
    demander({ titre: 'Verser la cagnotte', message, action: () => basculerVersement(t.id, tour) });
  };

  return (
    <>
      <Stack.Screen options={{ title: `Tour ${tour + 1}` }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Carte style={{ gap: 4 }}>
          <Text style={styles.aide}>Échéance : {formatDate(ech)}</Text>
          <Text style={styles.titre}>Bénéficiaire : {benef?.nom}</Text>
          {verse && (
            <View style={styles.verse}>
              <Ionicons name="checkmark-circle" size={18} color={couleurs.succes} />
              <Text style={{ color: couleurs.succes, fontWeight: '600' }}>Cagnotte versée</Text>
            </View>
          )}
        </Carte>

        <View style={styles.kpis}>
          <Kpi libelle={`Collecté (${payeurs}/${t.membres.length})`} valeur={m(collecteDuTour(t, tour))} couleur={complet ? couleurs.succes : couleurs.texte} />
          <Kpi libelle="Cagnotte attendue" valeur={m(cagnotteDuTour(t))} couleur={couleurs.primaire} />
          {penalitesTour > 0 && <Kpi libelle="Pénalités" valeur={m(penalitesTour)} couleur={couleurs.attention} />}
        </View>

        <TitreSection>Cotisations</TitreSection>
        {!complet && penaliteSiPayeAujourdhui > 0 && (
          <Text style={[styles.aide, { marginBottom: 8 }]}>
            Échéance dépassée : un paiement enregistré aujourd'hui inclut une pénalité de {m(penaliteSiPayeAujourdhui)}.
          </Text>
        )}
        <Carte style={{ paddingVertical: 4 }}>
          {t.membres.map((membre, idx) => {
            const p = paiementDe(t, membre.id, tour);
            const statut = statutCotisation(t, membre.id, tour, today);
            const couleurMoyen = MOYENS.find((x) => x.valeur === p?.moyen)?.couleur;
            return (
              <View key={membre.id} style={[styles.ligne, idx > 0 && styles.separateur]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.nom}>
                    {membre.nom}
                    {membre.id === benef?.id ? '  🏆' : ''}
                  </Text>
                  {p ? (
                    <Text style={styles.aide}>
                      {formatDate(p.date)} · <Text style={{ color: couleurMoyen, fontWeight: '600' }}>{libelleMoyen(p.moyen)}</Text>
                      {p.penalite > 0 ? ` · pénalité ${m(p.penalite)}` : ''}
                    </Text>
                  ) : (
                    <BadgeStatut statut={statut} />
                  )}
                </View>
                {p ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Détail du paiement de ${membre.nom}`}
                    onPress={() => setDetail(membre)}
                    style={({ pressed }) => [styles.paye, { opacity: pressed ? 0.7 : 1 }]}
                  >
                    <Ionicons name="checkmark-circle" size={24} color={couleurs.succes} />
                    <Ionicons name="receipt-outline" size={18} color={couleurs.texteSecondaire} />
                  </Pressable>
                ) : (
                  <>
                    <BoutonIcone icone="chatbubble-ellipses-outline" libelle={`Relancer ${membre.nom}`} onPress={() => relancer(membre)} />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Enregistrer le paiement de ${membre.nom}`}
                      onPress={() => setAPayer(membre)}
                      style={({ pressed }) => [styles.payer, { opacity: pressed ? 0.8 : 1 }]}
                    >
                      <Text style={styles.payerTexte}>Payé</Text>
                    </Pressable>
                  </>
                )}
              </View>
            );
          })}
        </Carte>

        <Bouton
          libelle="Partager l'état du tour au groupe"
          icone="people-outline"
          variante="secondaire"
          onPress={() => setEnvoi({ titre: 'Message pour le groupe', message: messageGroupe(t, tour, today), numero: null })}
          style={{ marginTop: 14 }}
        />
        <Bouton
          libelle={verse ? 'Annuler le versement' : `Verser la cagnotte à ${benef?.nom}`}
          icone={verse ? 'arrow-undo-outline' : 'gift-outline'}
          variante={verse ? 'secondaire' : 'primaire'}
          onPress={verser}
          style={{ marginTop: 10 }}
        />
      </ScrollView>

      <FeuillePaiement
        visible={aPayer !== null}
        onClose={() => setAPayer(null)}
        nomMembre={aPayer?.nom ?? ''}
        tour={tour}
        montant={t.montantCotisation}
        penalite={penaliteSiPayeAujourdhui}
        devise={t.devise}
        moyenParDefaut={(aPayer && dernierMoyen(t, aPayer.id)) || 'especes'}
        onValider={async (moyen, reference) => {
          if (aPayer) await enregistrerPaiement(t.id, aPayer.id, tour, { date: today, moyen, reference });
          setAPayer(null);
        }}
      />

      <FeuilleDetailPaiement
        visible={detail !== null && paiementDetail !== undefined}
        onClose={() => setDetail(null)}
        nomMembre={detail?.nom ?? ''}
        paiement={paiementDetail}
        devise={t.devise}
        onRecu={() => {
          const membre = detail;
          const p = paiementDetail;
          setDetail(null);
          if (membre && p) apresFermeture(() => envoyerA(membre, `Reçu pour ${membre.nom}`, messageRecu(t, membre, p)));
        }}
        onAnnuler={() => {
          const membre = detail;
          setDetail(null);
          if (!membre) return;
          apresFermeture(() =>
            demander({
              titre: 'Annuler le paiement ?',
              message: `La cotisation de ${membre.nom} pour le tour ${tour + 1} sera supprimée.`,
              danger: true,
              action: () => annulerPaiement(t.id, membre.id, tour),
            }),
          );
        }}
      />

      <FeuilleEnvoi
        visible={envoi !== null}
        onClose={() => setEnvoi(null)}
        titre={envoi?.titre ?? ''}
        message={envoi?.message ?? ''}
        numero={envoi?.numero ?? null}
        telephoneAffiche={envoi?.telephoneAffiche}
      />
    </>
  );
}

const styles = StyleSheet.create({
  titre: { fontSize: 18, fontWeight: '700', color: couleurs.texte },
  aide: { fontSize: 13, color: couleurs.texteSecondaire },
  verse: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  separateur: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.bordure },
  nom: { fontSize: 15, fontWeight: '600', color: couleurs.texte },
  paye: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10, borderRadius: 12, backgroundColor: couleurs.succesClair },
  payer: { backgroundColor: couleurs.primaire, borderRadius: 12, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  payerTexte: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
