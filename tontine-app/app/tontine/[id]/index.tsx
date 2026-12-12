import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Badge, BarreProgression, Bouton, BoutonIcone, Carte, EtatVide, Kpi, TitreSection } from '@/components/ui';
import { useConfirmation } from '@/components/confirmation';
import { couleurs } from '@/constants/theme';
import { useTontines } from '@/context/TontinesContext';
import { aujourdhui, formatDate, LIBELLES_FREQUENCE } from '@/lib/dates';
import {
  beneficiaire,
  cagnotteDuTour,
  echeance,
  formatMontant,
  impayes,
  nombreDeTours,
  payeursDuTour,
  statistiques,
  tourEnCours,
} from '@/lib/tontine';
import { demanderAutorisation, rappelsDisponibles } from '@/services/rappels';
import { partagerRapport } from '@/services/rapport';

export default function DetailTontine() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { obtenir, supprimer, definirRappels, echangerPlaces, chargement } = useTontines();
  const [editionOrdre, setEditionOrdre] = useState(false);
  const [export_, setExport] = useState(false);
  const t = obtenir(id);
  const demander = useConfirmation();
  const confirmer = (titre: string, message: string, action: () => void, danger = false) =>
    demander({ titre, message, action, danger });
  const informer = (titre: string, message: string) => demander({ titre, message, info: true });

  if (!t) {
    return chargement ? null : <EtatVide icone="alert-circle-outline" titre="Tontine introuvable" texte="Elle a peut-être été supprimée." />;
  }

  const today = aujourdhui();
  const s = statistiques(t, today);
  const enCours = tourEnCours(t);
  const listeImpayes = impayes(t, today);
  const m = (v: number) => formatMontant(v, t.devise);
  const tours = Array.from({ length: nombreDeTours(t) }, (_, i) => i);

  const exporter = async () => {
    setExport(true);
    try {
      await partagerRapport(t);
    } catch {
      informer('Erreur', "Le relevé n'a pas pu être généré.");
    } finally {
      setExport(false);
    }
  };

  const changerRappels = async (actifs: boolean) => {
    if (actifs && !(await demanderAutorisation())) {
      informer('Notifications refusées', "Autorisez les notifications dans les réglages du téléphone pour recevoir les rappels.");
      return;
    }
    await definirRappels(t.id, actifs);
  };

  return (
    <>
      <Stack.Screen options={{ title: t.nom }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Carte style={{ gap: 10 }}>
          <Text style={styles.resume}>
            {m(t.montantCotisation)} · {LIBELLES_FREQUENCE[t.frequence].toLowerCase()} · {t.membres.length} membres
          </Text>
          <Text style={styles.aide}>
            Cagnotte par tour : {m(cagnotteDuTour(t))}
            {t.penaliteRetard > 0 ? ` · pénalité de retard : ${m(t.penaliteRetard)}` : ''}
          </Text>
          <BarreProgression valeur={s.progression} />
          <Text style={styles.aide}>{t.toursVerses.length} / {t.membres.length} cagnottes versées</Text>
        </Carte>

        {enCours !== null ? (
          <Pressable onPress={() => router.push(`/tontine/${t.id}/tour/${enCours}`)}>
            <View style={styles.prochain}>
              <Ionicons name="trophy-outline" size={28} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={styles.prochainPetit}>Tour {enCours + 1} · {formatDate(echeance(t, enCours))}</Text>
                <Text style={styles.prochainGrand}>{beneficiaire(t, enCours)?.nom}</Text>
                <Text style={styles.prochainPetit}>
                  {payeursDuTour(t, enCours)} / {t.membres.length} ont cotisé
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#fff" />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.prochain, { backgroundColor: couleurs.succes }]}>
            <Ionicons name="checkmark-done-circle-outline" size={28} color="#fff" />
            <Text style={styles.prochainGrand}>Cycle terminé</Text>
          </View>
        )}

        <View style={styles.kpis}>
          <Kpi libelle="Collecté" valeur={m(s.totalCollecte)} />
          <Kpi libelle="Versé" valeur={m(s.totalVerse)} couleur={couleurs.primaire} />
          <Kpi libelle="Pénalités" valeur={m(s.totalPenalites)} couleur={couleurs.attention} />
          <Kpi libelle="Impayés" valeur={m(s.totalImpaye)} couleur={s.totalImpaye > 0 ? couleurs.danger : couleurs.succes} />
        </View>

        {listeImpayes.length > 0 && (
          <>
            <TitreSection>{`Impayés (${listeImpayes.length})`}</TitreSection>
            <Carte style={{ paddingVertical: 4 }}>
              {listeImpayes.map((i, idx) => (
                <Pressable
                  key={`${i.membre.id}-${i.tour}`}
                  onPress={() => router.push(`/tontine/${t.id}/tour/${i.tour}`)}
                  style={[styles.ligne, idx > 0 && styles.separateur]}
                >
                  <Ionicons name="alert-circle" size={20} color={couleurs.danger} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ligneTitre}>{i.membre.nom}</Text>
                    <Text style={styles.aide}>Tour {i.tour + 1} · échu le {formatDate(i.echeance)}</Text>
                  </View>
                  <Text style={[styles.montant, { color: couleurs.danger }]}>{m(i.montant + i.penalite)}</Text>
                </Pressable>
              ))}
            </Carte>
          </>
        )}

        <TitreSection>Calendrier des tours</TitreSection>
        <Carte style={{ paddingVertical: 4 }}>
          {tours.map((tour) => {
            const verse = t.toursVerses.includes(tour);
            const ech = echeance(t, tour);
            const payeurs = payeursDuTour(t, tour);
            return (
              <Pressable
                key={tour}
                onPress={() => router.push(`/tontine/${t.id}/tour/${tour}`)}
                style={[styles.ligne, tour > 0 && styles.separateur]}
              >
                <View style={[styles.rang, tour === enCours && { backgroundColor: couleurs.primaire }]}>
                  <Text style={[styles.rangTexte, tour === enCours && { color: '#fff' }]}>{tour + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ligneTitre}>{beneficiaire(t, tour)?.nom}</Text>
                  <Text style={styles.aide}>{formatDate(ech)} · {payeurs}/{t.membres.length} cotisations</Text>
                </View>
                {verse ? (
                  <Badge libelle="Versée" fond={couleurs.succesClair} texte={couleurs.succes} />
                ) : ech < today && payeurs < t.membres.length ? (
                  <Badge libelle="Incomplet" fond={couleurs.dangerClair} texte={couleurs.danger} />
                ) : tour === enCours ? (
                  <Badge libelle="En cours" fond={couleurs.primaireClair} texte={couleurs.primaire} />
                ) : null}
                <Ionicons name="chevron-forward" size={18} color={couleurs.texteSecondaire} />
              </Pressable>
            );
          })}
        </Carte>

        <TitreSection
          action={
            enCours !== null && t.membres.length > 1 ? (
              <Pressable
                onPress={() => setEditionOrdre((v) => !v)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.lienBouton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Ionicons name={editionOrdre ? 'checkmark' : 'swap-vertical'} size={16} color={couleurs.primaire} />
                <Text style={styles.lien}>{editionOrdre ? 'Terminé' : "Modifier l'ordre"}</Text>
              </Pressable>
            ) : undefined
          }
        >
          Membres et ordre de passage
        </TitreSection>
        {editionOrdre && (
          <Text style={[styles.aide, { marginBottom: 8 }]}>
            Utilisez les flèches pour changer qui reçoit la cagnotte à quel tour. Les membres déjà servis (cadenas) ne bougent plus.
          </Text>
        )}
        <Carte style={{ paddingVertical: 4 }}>
          {t.membres.map((membre, idx) => {
            const payes = t.paiements.filter((p) => p.membreId === membre.id);
            const retards = listeImpayes.filter((i) => i.membre.id === membre.id).length;
            const penalites = payes.reduce((sum, p) => sum + p.penalite, 0);
            return (
              <View key={membre.id} style={[styles.ligne, idx > 0 && styles.separateur]}>
                <View style={styles.rang}>
                  <Text style={styles.rangTexte}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ligneTitre}>{membre.nom}</Text>
                  <Text style={styles.aide}>
                    Bénéficiaire au tour {idx + 1}
                    {membre.telephone ? ` · ${membre.telephone}` : ''}
                  </Text>
                  <Text style={styles.aide}>
                    {payes.length} cotisation{payes.length > 1 ? 's' : ''} · {m(payes.reduce((sum, p) => sum + p.montant, 0))}
                    {penalites > 0 ? ` · ${m(penalites)} de pénalités` : ''}
                  </Text>
                </View>
                {editionOrdre ? (
                  t.toursVerses.includes(idx) ? (
                    <Ionicons name="lock-closed" size={20} color={couleurs.texteSecondaire} accessibilityLabel="Cagnotte déjà versée" />
                  ) : (
                    <>
                      <BoutonIcone
                        icone="arrow-up"
                        libelle={`Monter ${membre.nom}`}
                        desactive={idx === 0 || t.toursVerses.includes(idx - 1)}
                        onPress={() => echangerPlaces(t.id, idx, idx - 1)}
                      />
                      <BoutonIcone
                        icone="arrow-down"
                        libelle={`Descendre ${membre.nom}`}
                        desactive={idx === t.membres.length - 1 || t.toursVerses.includes(idx + 1)}
                        onPress={() => echangerPlaces(t.id, idx, idx + 1)}
                      />
                    </>
                  )
                ) : (
                  retards > 0 && <Badge libelle={`${retards} retard${retards > 1 ? 's' : ''}`} fond={couleurs.dangerClair} texte={couleurs.danger} />
                )}
              </View>
            );
          })}
        </Carte>

        <TitreSection>Rappels et rapports</TitreSection>
        {rappelsDisponibles && (
          <Carte style={[styles.ligne, { marginBottom: 10 }]}>
            <Ionicons name="notifications-outline" size={22} color={couleurs.primaire} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ligneTitre}>Rappels d'échéance</Text>
              <Text style={styles.aide}>La veille à 9 h et le jour même à 8 h.</Text>
            </View>
            <Switch value={t.rappelsActifs} onValueChange={changerRappels} trackColor={{ true: couleurs.primaire }} />
          </Carte>
        )}
        {Platform.OS === 'web' ? (
          <Text style={[styles.aide, { marginBottom: 4 }]}>Le relevé PDF et les rappels sont disponibles dans l'app installée sur le téléphone.</Text>
        ) : (
          <Bouton libelle="Partager le relevé (PDF)" icone="share-outline" onPress={exporter} chargement={export_} />
        )}
        <Bouton
          libelle="Supprimer la tontine"
          icone="trash-outline"
          variante="danger"
          style={{ marginTop: 10 }}
          onPress={() =>
            confirmer('Supprimer la tontine ?', `« ${t.nom} » et tout son historique seront définitivement supprimés.`, async () => {
              await supprimer(t.id);
              router.replace('/');
            }, true)
          }
        />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  resume: { fontSize: 16, fontWeight: '600', color: couleurs.texte },
  aide: { fontSize: 13, color: couleurs.texteSecondaire },
  prochain: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: couleurs.primaire, borderRadius: 14, padding: 16, marginTop: 12 },
  prochainPetit: { color: '#ccfbf1', fontSize: 13 },
  prochainGrand: { color: '#fff', fontSize: 20, fontWeight: '700', marginVertical: 2 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  separateur: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.bordure },
  ligneTitre: { fontSize: 15, fontWeight: '600', color: couleurs.texte },
  montant: { fontSize: 14, fontWeight: '700' },
  rang: { width: 30, height: 30, borderRadius: 15, backgroundColor: couleurs.primaireClair, alignItems: 'center', justifyContent: 'center' },
  rangTexte: { color: couleurs.primaire, fontWeight: '700' },
  lienBouton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  lien: { color: couleurs.primaire, fontWeight: '600', fontSize: 14 },
});
