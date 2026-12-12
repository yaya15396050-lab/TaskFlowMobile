import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Bouton, BoutonIcone, Carte, Champ, Segment, TitreSection } from '@/components/ui';
import { useConfirmation } from '@/components/confirmation';
import { couleurs } from '@/constants/theme';
import { useTontines } from '@/context/TontinesContext';
import { aujourdhui, echeanceDuTour, estDateValide, formatDate } from '@/lib/dates';
import { formatMontant } from '@/lib/tontine';
import type { Frequence, Membre } from '@/lib/types';
import { demanderAutorisation, rappelsDisponibles } from '@/services/rappels';
import { nouvelId } from '@/services/stockage';
import { INDICATIF_PAR_DEFAUT } from '@/lib/paiement';

const FREQUENCES: { valeur: Frequence; libelle: string }[] = [
  { valeur: 'hebdomadaire', libelle: 'Semaine' },
  { valeur: 'bimensuelle', libelle: '2 semaines' },
  { valeur: 'mensuelle', libelle: 'Mois' },
];

const versNombre = (s: string) => Number(s.replace(/[\s ]/g, '').replace(',', '.'));

export default function NouvelleTontine() {
  const router = useRouter();
  const { creer } = useTontines();
  const demander = useConfirmation();
  const confirmer = (titre: string, message: string, action: () => void, danger = false) =>
    demander({ titre, message, action, danger });
  const informer = (titre: string, message: string) => demander({ titre, message, info: true });

  const [nom, setNom] = useState('');
  const [montant, setMontant] = useState('');
  const [frequence, setFrequence] = useState<Frequence>('mensuelle');
  const [dateDebut, setDateDebut] = useState(aujourdhui());
  const [penalite, setPenalite] = useState('0');
  const [devise, setDevise] = useState('FCFA');
  const [telTresorier, setTelTresorier] = useState('');
  const [indicatif, setIndicatif] = useState(INDICATIF_PAR_DEFAUT);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [nomMembre, setNomMembre] = useState('');
  const [telMembre, setTelMembre] = useState('');
  const [rappels, setRappels] = useState(rappelsDisponibles);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [enregistrement, setEnregistrement] = useState(false);

  const ajouterMembre = () => {
    const n = nomMembre.trim();
    if (!n) return;
    setMembres((m) => [...m, { id: nouvelId(), nom: n, telephone: telMembre.trim() || undefined }]);
    setNomMembre('');
    setTelMembre('');
    setErreurs((e) => ({ ...e, membres: '' }));
  };

  const deplacer = (index: number, delta: number) => {
    setMembres((m) => {
      const cible = index + delta;
      if (cible < 0 || cible >= m.length) return m;
      const copie = [...m];
      [copie[index], copie[cible]] = [copie[cible], copie[index]];
      return copie;
    });
  };

  const melanger = () => {
    setMembres((m) => {
      const copie = [...m];
      for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
      }
      return copie;
    });
  };

  const valider = async () => {
    const e: Record<string, string> = {};
    const montantNum = versNombre(montant);
    const penaliteNum = versNombre(penalite || '0');
    if (!nom.trim()) e.nom = 'Donnez un nom à la tontine.';
    if (!Number.isFinite(montantNum) || montantNum <= 0) e.montant = 'Saisissez un montant positif.';
    if (!Number.isFinite(penaliteNum) || penaliteNum < 0) e.penalite = 'Saisissez un montant (0 si aucune pénalité).';
    if (!estDateValide(dateDebut)) e.dateDebut = 'Format attendu : AAAA-MM-JJ (ex. 2027-01-05).';
    if (membres.length < 2) e.membres = 'Ajoutez au moins 2 membres.';
    if (!devise.trim()) e.devise = 'Indiquez une devise.';
    setErreurs(e);
    if (Object.keys(e).length > 0) return;

    setEnregistrement(true);
    try {
      const actifs = rappels && (await demanderAutorisation());
      const t = await creer({
        nom: nom.trim(),
        montantCotisation: montantNum,
        frequence,
        dateDebut,
        penaliteRetard: penaliteNum,
        devise: devise.trim(),
        membres,
        rappelsActifs: actifs,
        telephoneTresorier: telTresorier.trim() || undefined,
        indicatif: indicatif.replace(/\D/g, '') || INDICATIF_PAR_DEFAUT,
      });
      router.replace(`/tontine/${t.id}`);
    } catch {
      informer('Erreur', "La tontine n'a pas pu être enregistrée.");
      setEnregistrement(false);
    }
  };

  const montantNum = versNombre(montant);
  const apercu =
    membres.length >= 2 && montantNum > 0 && estDateValide(dateDebut)
      ? `Chaque tour, le bénéficiaire reçoit ${formatMontant(montantNum * membres.length, devise || 'FCFA')}. Dernier tour le ${formatDate(echeanceDuTour(dateDebut, frequence, membres.length - 1))}.`
      : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <TitreSection>Paramètres</TitreSection>
        <Champ libelle="Nom de la tontine" placeholder="Ex. Tontine des amies du quartier" value={nom} onChangeText={setNom} erreur={erreurs.nom} />
        <View style={styles.rangee}>
          <View style={{ flex: 2 }}>
            <Champ libelle="Cotisation par membre" placeholder="10000" keyboardType="numeric" value={montant} onChangeText={setMontant} erreur={erreurs.montant} />
          </View>
          <View style={{ flex: 1 }}>
            <Champ libelle="Devise" value={devise} onChangeText={setDevise} autoCapitalize="characters" erreur={erreurs.devise} />
          </View>
        </View>
        <Text style={styles.libelle}>Fréquence</Text>
        <Segment options={FREQUENCES} valeur={frequence} onChange={setFrequence} />
        <Champ
          libelle="Première échéance"
          placeholder="AAAA-MM-JJ"
          value={dateDebut}
          onChangeText={setDateDebut}
          erreur={erreurs.dateDebut}
          aide={estDateValide(dateDebut) ? formatDate(dateDebut) : undefined}
          autoCorrect={false}
        />
        <Champ
          libelle="Pénalité de retard"
          keyboardType="numeric"
          value={penalite}
          onChangeText={setPenalite}
          erreur={erreurs.penalite}
          aide="Ajoutée à une cotisation payée après l'échéance."
        />

        <TitreSection>Réception des cotisations</TitreSection>
        <View style={styles.rangee}>
          <View style={{ width: 90 }}>
            <Champ libelle="Indicatif" keyboardType="number-pad" value={indicatif} onChangeText={setIndicatif} />
          </View>
          <View style={{ flex: 1 }}>
            <Champ
              libelle="N° Mobile Money du trésorier"
              placeholder="07 00 00 00 00"
              keyboardType="phone-pad"
              value={telTresorier}
              onChangeText={setTelTresorier}
            />
          </View>
        </View>
        <Text style={[styles.aide, { marginTop: -6, marginBottom: 4 }]}>
          Optionnel. Indiqué aux membres dans les relances WhatsApp / SMS.
        </Text>

        <TitreSection action={membres.length > 1 ? <Pressable onPress={melanger} accessibilityRole="button" style={styles.lienBouton}><Ionicons name="shuffle" size={16} color={couleurs.primaire} /><Text style={styles.lien}>Tirage au sort</Text></Pressable> : undefined}>
          {`Membres et ordre de passage (${membres.length})`}
        </TitreSection>
        <Carte style={{ gap: 0, paddingVertical: membres.length ? 4 : 16 }}>
          {membres.length === 0 && <Text style={styles.aide}>Le 1er membre de la liste reçoit la cagnotte au 1er tour, et ainsi de suite.</Text>}
          {membres.map((m, i) => (
            <View key={m.id} style={[styles.membre, i > 0 && styles.separateur]}>
              <View style={styles.rang}><Text style={styles.rangTexte}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.membreNom}>{m.nom}</Text>
                {m.telephone ? <Text style={styles.aide}>{m.telephone}</Text> : null}
              </View>
              <BoutonIcone icone="arrow-up" libelle={`Monter ${m.nom}`} onPress={() => deplacer(i, -1)} desactive={i === 0} />
              <BoutonIcone icone="arrow-down" libelle={`Descendre ${m.nom}`} onPress={() => deplacer(i, 1)} desactive={i === membres.length - 1} />
              <View style={{ width: 4 }} />
              <BoutonIcone
                icone="trash-outline"
                libelle={`Retirer ${m.nom}`}
                couleur={couleurs.danger}
                fond={couleurs.dangerClair}
                onPress={() => setMembres((l) => l.filter((x) => x.id !== m.id))}
              />
            </View>
          ))}
        </Carte>
        {erreurs.membres ? <Text style={styles.erreur}>{erreurs.membres}</Text> : null}

        <View style={[styles.rangee, { marginTop: 12 }]}>
          <View style={{ flex: 1 }}>
            <Champ libelle="Nom" placeholder="Nom du membre" value={nomMembre} onChangeText={setNomMembre} onSubmitEditing={ajouterMembre} returnKeyType="done" />
          </View>
          <View style={{ flex: 1 }}>
            <Champ libelle="Téléphone (optionnel)" placeholder="07 00 00 00 00" keyboardType="phone-pad" value={telMembre} onChangeText={setTelMembre} />
          </View>
        </View>
        <Bouton libelle="Ajouter le membre" icone="person-add-outline" variante="secondaire" onPress={ajouterMembre} desactive={!nomMembre.trim()} />

        {rappelsDisponibles && (
          <>
            <TitreSection>Rappels</TitreSection>
            <Carte style={styles.rangeeRappel}>
              <View style={{ flex: 1 }}>
                <Text style={styles.membreNom}>Me rappeler les échéances</Text>
                <Text style={styles.aide}>La veille à 9 h et le jour même à 8 h.</Text>
              </View>
              <Switch value={rappels} onValueChange={setRappels} trackColor={{ true: couleurs.primaire }} />
            </Carte>
          </>
        )}

        {apercu && (
          <View style={styles.apercu}>
            <Ionicons name="information-circle-outline" size={18} color={couleurs.primaire} />
            <Text style={styles.apercuTexte}>{apercu}</Text>
          </View>
        )}

        <Bouton libelle="Créer la tontine" icone="checkmark" onPress={valider} chargement={enregistrement} style={{ marginTop: 20 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', gap: 10 },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: 6 },
  lien: { color: couleurs.primaire, fontWeight: '600', fontSize: 14 },
  lienBouton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  aide: { fontSize: 13, color: couleurs.texteSecondaire },
  erreur: { color: couleurs.danger, fontSize: 12, marginTop: 6 },
  membre: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  separateur: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.bordure },
  rang: { width: 28, height: 28, borderRadius: 14, backgroundColor: couleurs.primaireClair, alignItems: 'center', justifyContent: 'center' },
  rangTexte: { color: couleurs.primaire, fontWeight: '700' },
  membreNom: { fontSize: 15, fontWeight: '600', color: couleurs.texte },
  rangeeRappel: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  apercu: { flexDirection: 'row', gap: 8, backgroundColor: couleurs.primaireClair, borderRadius: 10, padding: 12, marginTop: 20 },
  apercuTexte: { flex: 1, color: couleurs.primaire, fontSize: 14, lineHeight: 20 },
});
