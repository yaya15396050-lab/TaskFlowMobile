import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, BarreProgression, Carte, EtatVide, Kpi } from '@/components/ui';
import { couleurs } from '@/constants/theme';
import { useTontines } from '@/context/TontinesContext';
import { formatDate, LIBELLES_FREQUENCE } from '@/lib/dates';
import { estTerminee, formatMontant, statistiques, tourEnCours } from '@/lib/tontine';
import type { Tontine } from '@/lib/types';

function CarteTontine({ t }: { t: Tontine }) {
  const s = statistiques(t);
  const enCours = tourEnCours(t);
  const terminee = estTerminee(t);
  return (
    <Link href={`/tontine/${t.id}`} asChild>
      <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
        <Carte style={{ gap: 10 }}>
          <View style={styles.ligne}>
            <Text style={styles.nom} numberOfLines={1}>{t.nom}</Text>
            {terminee ? (
              <Badge libelle="Terminée" fond={couleurs.succesClair} texte={couleurs.succes} />
            ) : s.nombreImpayes > 0 ? (
              <Badge libelle={`${s.nombreImpayes} impayé${s.nombreImpayes > 1 ? 's' : ''}`} fond={couleurs.dangerClair} texte={couleurs.danger} />
            ) : (
              <Badge libelle="À jour" fond={couleurs.primaireClair} texte={couleurs.primaire} />
            )}
          </View>
          <Text style={styles.sousTitre}>
            {formatMontant(t.montantCotisation, t.devise)} · {LIBELLES_FREQUENCE[t.frequence].toLowerCase()} · {t.membres.length} membres
          </Text>
          {!terminee && enCours !== null && (
            <View style={styles.prochain}>
              <Ionicons name="calendar-outline" size={16} color={couleurs.primaire} />
              <Text style={styles.prochainTexte}>
                Tour {enCours + 1} · {s.prochaineEcheance ? formatDate(s.prochaineEcheance) : ''} · {s.prochainBeneficiaire?.nom}
              </Text>
            </View>
          )}
          <BarreProgression valeur={s.progression} />
          <Text style={styles.progressionTexte}>
            {t.toursVerses.length} / {t.membres.length} cagnottes versées
          </Text>
        </Carte>
      </Pressable>
    </Link>
  );
}

export default function Accueil() {
  const { tontines, chargement } = useTontines();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (chargement) {
    return <ActivityIndicator style={{ marginTop: 40 }} color={couleurs.primaire} />;
  }

  // Totaux globaux (les tontines peuvent avoir des devises différentes : on n'agrège que la devise principale).
  const devise = tontines[0]?.devise ?? 'FCFA';
  const memeDevise = tontines.filter((t) => t.devise === devise);
  const totaux = memeDevise.reduce(
    (acc, t) => {
      const s = statistiques(t);
      acc.collecte += s.totalCollecte;
      acc.impaye += s.totalImpaye;
      acc.impayes += s.nombreImpayes;
      return acc;
    },
    { collecte: 0, impaye: 0, impayes: 0 },
  );
  const actives = tontines.filter((t) => !estTerminee(t)).length;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={tontines}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 + insets.bottom, gap: 12 }}
        ListHeaderComponent={
          tontines.length > 0 ? (
            <View style={styles.kpis}>
              <Kpi libelle="Tontines actives" valeur={String(actives)} couleur={couleurs.primaire} />
              <Kpi libelle="Total collecté" valeur={formatMontant(totaux.collecte, devise)} />
              <Kpi
                libelle={`Impayés (${totaux.impayes})`}
                valeur={formatMontant(totaux.impaye, devise)}
                couleur={totaux.impaye > 0 ? couleurs.danger : couleurs.succes}
              />
            </View>
          ) : null
        }
        renderItem={({ item }) => <CarteTontine t={item} />}
        ListEmptyComponent={
          <EtatVide
            icone="people-circle-outline"
            titre="Aucune tontine"
            texte="Créez votre première tontine : définissez le montant, la fréquence et l'ordre de passage des membres."
          />
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Nouvelle tontine"
        onPress={() => router.push('/tontine/nouvelle')}
        style={({ pressed }) => [styles.fab, { bottom: 24 + insets.bottom, opacity: pressed ? 0.85 : 1 }]}
      >
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={styles.fabTexte}>Nouvelle tontine</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4 },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nom: { fontSize: 18, fontWeight: '700', color: couleurs.texte, flex: 1 },
  sousTitre: { fontSize: 14, color: couleurs.texteSecondaire },
  prochain: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: couleurs.primaireClair, borderRadius: 8, padding: 8 },
  prochainTexte: { color: couleurs.primaire, fontWeight: '600', fontSize: 14, flex: 1 },
  progressionTexte: { fontSize: 12, color: couleurs.texteSecondaire },
  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: couleurs.primaire,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  fabTexte: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
