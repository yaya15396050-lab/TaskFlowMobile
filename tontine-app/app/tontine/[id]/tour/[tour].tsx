import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BadgeStatut, Bouton, Carte, EtatVide, Kpi, TitreSection } from '@/components/ui';
import { couleurs } from '@/constants/theme';
import { useTontines } from '@/context/TontinesContext';
import { aujourdhui, formatDate } from '@/lib/dates';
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

function confirmer(titre: string, message: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titre}\n\n${message}`)) action();
    return;
  }
  Alert.alert(titre, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Confirmer', onPress: action },
  ]);
}

export default function EcranTour() {
  const { id, tour: tourParam } = useLocalSearchParams<{ id: string; tour: string }>();
  const { obtenir, enregistrerPaiement, annulerPaiement, basculerVersement } = useTontines();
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

  const verser = () => {
    if (verse) {
      confirmer('Annuler le versement ?', `La cagnotte du tour ${tour + 1} sera marquée comme non versée.`, () => basculerVersement(t.id, tour));
      return;
    }
    const message = complet
      ? `Confirmez la remise de ${m(cagnotteDuTour(t))} à ${benef?.nom}.`
      : `Attention : seulement ${payeurs} membre(s) sur ${t.membres.length} ont cotisé (${m(collecteDuTour(t, tour))} collectés). Confirmer la remise de la cagnotte à ${benef?.nom} ?`;
    confirmer('Verser la cagnotte', message, () => basculerVersement(t.id, tour));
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
            return (
              <View key={membre.id} style={[styles.ligne, idx > 0 && styles.separateur]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.nom}>
                    {membre.nom}
                    {membre.id === benef?.id ? '  🏆' : ''}
                  </Text>
                  {p ? (
                    <Text style={styles.aide}>
                      Payé le {formatDate(p.date)}
                      {p.penalite > 0 ? ` · pénalité ${m(p.penalite)}` : ''}
                    </Text>
                  ) : (
                    <BadgeStatut statut={statut} />
                  )}
                </View>
                {p ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Annuler le paiement de ${membre.nom}`}
                    hitSlop={8}
                    onPress={() => confirmer('Annuler le paiement ?', `La cotisation de ${membre.nom} pour le tour ${tour + 1} sera supprimée.`, () => annulerPaiement(t.id, membre.id, tour))}
                    style={styles.coche}
                  >
                    <Ionicons name="checkmark-circle" size={32} color={couleurs.succes} />
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Enregistrer le paiement de ${membre.nom}`}
                    onPress={() => enregistrerPaiement(t.id, membre.id, tour, today)}
                    style={({ pressed }) => [styles.payer, { opacity: pressed ? 0.8 : 1 }]}
                  >
                    <Text style={styles.payerTexte}>
                      Payé{penaliteSiPayeAujourdhui > 0 ? ` (+${m(penaliteSiPayeAujourdhui)})` : ''}
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </Carte>

        <Bouton
          libelle={verse ? 'Annuler le versement' : `Verser la cagnotte à ${benef?.nom}`}
          icone={verse ? 'arrow-undo-outline' : 'gift-outline'}
          variante={verse ? 'secondaire' : 'primaire'}
          onPress={verser}
          style={{ marginTop: 20 }}
        />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  titre: { fontSize: 18, fontWeight: '700', color: couleurs.texte },
  aide: { fontSize: 13, color: couleurs.texteSecondaire },
  verse: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  separateur: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.bordure },
  nom: { fontSize: 15, fontWeight: '600', color: couleurs.texte },
  coche: { padding: 2 },
  payer: { backgroundColor: couleurs.primaire, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  payerTexte: { color: '#fff', fontWeight: '600', fontSize: 14 },
});
