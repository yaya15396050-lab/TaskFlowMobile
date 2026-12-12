import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { couleurs, rayon } from '@/constants/theme';
import type { StatutCotisation } from '@/lib/types';

export function Carte({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.carte, style]}>{children}</View>;
}

export function TitreSection({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <View style={styles.titreSection}>
      <Text style={styles.titreSectionTexte}>{children}</Text>
      {action}
    </View>
  );
}

export function Kpi({ libelle, valeur, couleur = couleurs.texte }: { libelle: string; valeur: string; couleur?: string }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiLibelle}>{libelle}</Text>
      <Text style={[styles.kpiValeur, { color: couleur }]} numberOfLines={1} adjustsFontSizeToFit>
        {valeur}
      </Text>
    </View>
  );
}

const STATUTS: Record<StatutCotisation, { libelle: string; fond: string; texte: string }> = {
  paye: { libelle: 'Payé', fond: couleurs.succesClair, texte: couleurs.succes },
  en_retard: { libelle: 'En retard', fond: couleurs.dangerClair, texte: couleurs.danger },
  a_venir: { libelle: 'À venir', fond: couleurs.bordure, texte: couleurs.texteSecondaire },
};

export function BadgeStatut({ statut }: { statut: StatutCotisation }) {
  const s = STATUTS[statut];
  return <Badge libelle={s.libelle} fond={s.fond} texte={s.texte} />;
}

export function Badge({ libelle, fond, texte }: { libelle: string; fond: string; texte: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: fond }]}>
      <Text style={[styles.badgeTexte, { color: texte }]}>{libelle}</Text>
    </View>
  );
}

type VarianteBouton = 'primaire' | 'secondaire' | 'danger';

export function Bouton({
  libelle,
  onPress,
  icone,
  variante = 'primaire',
  desactive,
  chargement,
  style,
}: {
  libelle: string;
  onPress: () => void;
  icone?: keyof typeof Ionicons.glyphMap;
  variante?: VarianteBouton;
  desactive?: boolean;
  chargement?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fond = variante === 'primaire' ? couleurs.primaire : variante === 'danger' ? couleurs.dangerClair : couleurs.primaireClair;
  const texte = variante === 'primaire' ? '#fff' : variante === 'danger' ? couleurs.danger : couleurs.primaire;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={desactive || chargement}
      style={({ pressed }) => [
        styles.bouton,
        { backgroundColor: fond, opacity: desactive ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {chargement ? (
        <ActivityIndicator color={texte} />
      ) : (
        <>
          {icone && <Ionicons name={icone} size={18} color={texte} />}
          <Text style={[styles.boutonTexte, { color: texte }]}>{libelle}</Text>
        </>
      )}
    </Pressable>
  );
}

/** Bouton d'icône avec une zone tactile de 44 px (taille minimale confortable au doigt). */
export function BoutonIcone({
  icone,
  onPress,
  libelle,
  desactive,
  couleur = couleurs.primaire,
  fond = couleurs.primaireClair,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  libelle: string;
  desactive?: boolean;
  couleur?: string;
  fond?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ disabled: !!desactive }}
      onPress={onPress}
      disabled={desactive}
      style={({ pressed }) => [
        styles.boutonIcone,
        { backgroundColor: desactive ? 'transparent' : fond, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Ionicons name={icone} size={22} color={desactive ? couleurs.bordure : couleur} />
    </Pressable>
  );
}

export function Champ({ libelle, erreur, aide, ...props }: TextInputProps & { libelle: string; erreur?: string; aide?: string }) {
  return (
    <View style={styles.champ}>
      <Text style={styles.champLibelle}>{libelle}</Text>
      <TextInput
        placeholderTextColor={couleurs.texteSecondaire}
        {...props}
        style={[styles.champInput, erreur ? { borderColor: couleurs.danger } : null, props.style]}
      />
      {erreur ? <Text style={styles.champErreur}>{erreur}</Text> : aide ? <Text style={styles.champAide}>{aide}</Text> : null}
    </View>
  );
}

export function Segment<T extends string>({
  options,
  valeur,
  onChange,
}: {
  options: { valeur: T; libelle: string }[];
  valeur: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const actif = o.valeur === valeur;
        return (
          <Pressable
            key={o.valeur}
            onPress={() => onChange(o.valeur)}
            style={[styles.segmentOption, actif && styles.segmentActif]}
            accessibilityRole="button"
            accessibilityState={{ selected: actif }}
          >
            <Text style={[styles.segmentTexte, actif && styles.segmentTexteActif]}>{o.libelle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BarreProgression({ valeur }: { valeur: number }) {
  return (
    <View style={styles.barre}>
      <View style={[styles.barreRemplie, { width: `${Math.round(Math.min(1, Math.max(0, valeur)) * 100)}%` }]} />
    </View>
  );
}

export function EtatVide({ icone, titre, texte }: { icone: keyof typeof Ionicons.glyphMap; titre: string; texte: string }) {
  return (
    <View style={styles.vide}>
      <Ionicons name={icone} size={48} color={couleurs.primaire} />
      <Text style={styles.videTitre}>{titre}</Text>
      <Text style={styles.videTexte}>{texte}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: couleurs.carte,
    borderRadius: rayon,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: couleurs.bordure,
  },
  titreSection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 20, marginBottom: 8, minHeight: 24 },
  titreSectionTexte: { flex: 1, fontSize: 13, fontWeight: '700', color: couleurs.texteSecondaire, textTransform: 'uppercase', letterSpacing: 0.6 },
  kpi: { flex: 1, minWidth: 140, backgroundColor: couleurs.carte, borderRadius: rayon, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: couleurs.bordure },
  kpiLibelle: { fontSize: 12, color: couleurs.texteSecondaire },
  kpiValeur: { fontSize: 17, fontWeight: '700', marginTop: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeTexte: { fontSize: 12, fontWeight: '600' },
  bouton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 16, minHeight: 48 },
  boutonTexte: { fontSize: 15, fontWeight: '600' },
  boutonIcone: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  champ: { marginBottom: 14 },
  champLibelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte, marginBottom: 6 },
  champInput: { backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.bordure, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: couleurs.texte },
  champErreur: { color: couleurs.danger, fontSize: 12, marginTop: 4 },
  champAide: { color: couleurs.texteSecondaire, fontSize: 12, marginTop: 4 },
  segment: { flexDirection: 'row', backgroundColor: couleurs.bordure, borderRadius: 10, padding: 3, marginBottom: 14 },
  segmentOption: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  segmentActif: { backgroundColor: couleurs.carte },
  segmentTexte: { fontSize: 13, color: couleurs.texteSecondaire, fontWeight: '500' },
  segmentTexteActif: { color: couleurs.primaire, fontWeight: '700' },
  barre: { height: 6, borderRadius: 3, backgroundColor: couleurs.bordure, overflow: 'hidden' },
  barreRemplie: { height: 6, backgroundColor: couleurs.primaire, borderRadius: 3 },
  vide: { alignItems: 'center', padding: 32, gap: 8 },
  videTitre: { fontSize: 18, fontWeight: '700', color: couleurs.texte, marginTop: 8 },
  videTexte: { fontSize: 14, color: couleurs.texteSecondaire, textAlign: 'center', lineHeight: 20 },
});
