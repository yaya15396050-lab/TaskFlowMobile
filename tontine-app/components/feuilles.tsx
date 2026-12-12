import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bouton, Champ } from '@/components/ui';
import { couleurs } from '@/constants/theme';
import { formatDate } from '@/lib/dates';
import { lienSms, lienWhatsApp, libelleMoyen, MOYENS } from '@/lib/paiement';
import { formatMontant } from '@/lib/tontine';
import type { MoyenPaiement, Paiement } from '@/lib/types';

/** Panneau qui monte du bas de l'écran. */
export function Feuille({
  visible,
  onClose,
  titre,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  titre: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.fond}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" />
          <View style={[styles.panneau, { paddingBottom: 20 + insets.bottom }]}>
            <View style={styles.entete}>
              <Text style={styles.titre} numberOfLines={2}>{titre}</Text>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fermer" style={styles.fermer}>
                <Ionicons name="close" size={24} color={couleurs.texteSecondaire} />
              </Pressable>
            </View>
            {children}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * Bouton qui ouvre un lien externe (WhatsApp, SMS).
 * Sur le web c'est un vrai lien <a> : certains navigateurs intégrés bloquent window.open.
 */
function BoutonLien({ url, libelle, icone, couleur }: { url: string; libelle: string; icone: keyof typeof Ionicons.glyphMap; couleur: string }) {
  const contenu = (
    <>
      <Ionicons name={icone} size={20} color="#fff" />
      <Text style={styles.lienTexte}>{libelle}</Text>
    </>
  );
  if (Platform.OS === 'web') {
    const propsWeb = { href: url, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } } as object;
    return (
      <Text {...propsWeb} accessibilityRole="link" style={[styles.lien, { backgroundColor: couleur }]}>
        {contenu}
      </Text>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => Linking.openURL(url).catch(() => {})}
      style={({ pressed }) => [styles.lien, { backgroundColor: couleur, opacity: pressed ? 0.85 : 1 }]}
    >
      {contenu}
    </Pressable>
  );
}

/** Envoi d'un message prêt à partir (relance, reçu) par WhatsApp, SMS ou copier-coller. */
export function FeuilleEnvoi({
  visible,
  onClose,
  titre,
  message,
  numero,
  telephoneAffiche,
}: {
  visible: boolean;
  onClose: () => void;
  titre: string;
  message: string;
  /** Numéro international sans « + », ou null si le membre n'a pas de téléphone. */
  numero: string | null;
  telephoneAffiche?: string;
}) {
  const [copie, setCopie] = useState(false);
  useEffect(() => {
    if (!visible) setCopie(false);
  }, [visible]);

  const copier = async () => {
    try {
      await Clipboard.setStringAsync(message);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  };

  return (
    <Feuille visible={visible} onClose={onClose} titre={titre}>
      <ScrollView style={styles.apercu} contentContainerStyle={{ padding: 12 }}>
        <Text style={styles.apercuTexte} selectable>{message}</Text>
      </ScrollView>
      {numero ? (
        <Text style={styles.aide}>Destinataire : {telephoneAffiche ?? `+${numero}`}</Text>
      ) : (
        <Text style={styles.aide}>
          Pas de numéro enregistré pour ce membre : WhatsApp vous laissera choisir le contact, ou copiez le message.
        </Text>
      )}
      <View style={styles.actions}>
        <BoutonLien url={lienWhatsApp(numero, message)} libelle="WhatsApp" icone="logo-whatsapp" couleur="#16a34a" />
        {numero && <BoutonLien url={lienSms(numero, message)} libelle="SMS" icone="chatbubble-ellipses-outline" couleur={couleurs.primaire} />}
      </View>
      <Bouton
        libelle={copie ? 'Message copié' : 'Copier le message'}
        icone={copie ? 'checkmark' : 'copy-outline'}
        variante="secondaire"
        onPress={copier}
      />
    </Feuille>
  );
}

export function ChoixMoyen({ valeur, onChange }: { valeur: MoyenPaiement; onChange: (m: MoyenPaiement) => void }) {
  return (
    <View style={styles.puces}>
      {MOYENS.map((m) => {
        const actif = m.valeur === valeur;
        return (
          <Pressable
            key={m.valeur}
            accessibilityRole="button"
            accessibilityState={{ selected: actif }}
            onPress={() => onChange(m.valeur)}
            style={[styles.puce, actif && { backgroundColor: m.couleur, borderColor: m.couleur }]}
          >
            <Text style={[styles.puceTexte, actif && { color: '#fff' }]}>{m.libelle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Saisie d'une cotisation : moyen de paiement et référence de transaction. */
export function FeuillePaiement({
  visible,
  onClose,
  nomMembre,
  tour,
  montant,
  penalite,
  devise,
  moyenParDefaut,
  onValider,
}: {
  visible: boolean;
  onClose: () => void;
  nomMembre: string;
  tour: number;
  montant: number;
  penalite: number;
  devise: string;
  moyenParDefaut: MoyenPaiement;
  onValider: (moyen: MoyenPaiement, reference: string) => Promise<void>;
}) {
  const [moyen, setMoyen] = useState<MoyenPaiement>(moyenParDefaut);
  const [reference, setReference] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (visible) {
      setMoyen(moyenParDefaut);
      setReference('');
      setEnvoi(false);
    }
  }, [visible, moyenParDefaut]);

  const m = (v: number) => formatMontant(v, devise);
  return (
    <Feuille visible={visible} onClose={onClose} titre={`Cotisation de ${nomMembre} · tour ${tour + 1}`}>
      <Text style={styles.montant}>{m(montant + penalite)}</Text>
      {penalite > 0 && <Text style={styles.aide}>Dont {m(penalite)} de pénalité de retard (échéance dépassée).</Text>}
      <Text style={styles.libelle}>Payé par</Text>
      <ChoixMoyen valeur={moyen} onChange={setMoyen} />
      {moyen !== 'especes' && (
        <Champ
          libelle="Référence de la transaction (optionnel)"
          placeholder="Ex. MP240512.1234.A56789"
          value={reference}
          onChangeText={setReference}
          autoCapitalize="characters"
          autoCorrect={false}
          aide="Le code reçu par SMS de l'opérateur : utile en cas de contestation."
        />
      )}
      <Bouton
        libelle="Enregistrer le paiement"
        icone="checkmark"
        chargement={envoi}
        onPress={async () => {
          setEnvoi(true);
          await onValider(moyen, reference);
        }}
      />
    </Feuille>
  );
}

/** Détail d'une cotisation déjà payée : envoi du reçu ou annulation. */
export function FeuilleDetailPaiement({
  visible,
  onClose,
  nomMembre,
  paiement,
  devise,
  onRecu,
  onAnnuler,
}: {
  visible: boolean;
  onClose: () => void;
  nomMembre: string;
  paiement: Paiement | undefined;
  devise: string;
  onRecu: () => void;
  onAnnuler: () => void;
}) {
  if (!paiement) return null;
  const m = (v: number) => formatMontant(v, devise);
  const lignes: [string, string][] = [
    ['Montant', m(paiement.montant)],
    ...(paiement.penalite > 0 ? ([['Pénalité', m(paiement.penalite)]] as [string, string][]) : []),
    ['Date', formatDate(paiement.date)],
    ['Moyen', libelleMoyen(paiement.moyen)],
    ...(paiement.reference ? ([['Référence', paiement.reference]] as [string, string][]) : []),
  ];
  return (
    <Feuille visible={visible} onClose={onClose} titre={`${nomMembre} · tour ${paiement.tour + 1}`}>
      <View style={styles.tableau}>
        {lignes.map(([cle, val]) => (
          <View key={cle} style={styles.ligneTableau}>
            <Text style={styles.aide}>{cle}</Text>
            <Text style={styles.valeur} selectable>{val}</Text>
          </View>
        ))}
      </View>
      <Bouton libelle="Envoyer le reçu" icone="receipt-outline" onPress={onRecu} />
      <Bouton libelle="Annuler ce paiement" icone="arrow-undo-outline" variante="danger" onPress={onAnnuler} style={{ marginTop: 10 }} />
    </Feuille>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  panneau: {
    backgroundColor: couleurs.fond,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 12,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titre: { flex: 1, fontSize: 18, fontWeight: '700', color: couleurs.texte },
  fermer: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  aide: { fontSize: 13, color: couleurs.texteSecondaire, lineHeight: 18 },
  libelle: { fontSize: 14, fontWeight: '600', color: couleurs.texte },
  montant: { fontSize: 28, fontWeight: '800', color: couleurs.primaire },
  apercu: { maxHeight: 240, backgroundColor: couleurs.carte, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: couleurs.bordure },
  apercuTexte: { fontSize: 14, color: couleurs.texte, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10 },
  lien: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    minHeight: 48,
    paddingVertical: 13,
    paddingHorizontal: 12,
    textDecorationLine: 'none',
    display: 'flex',
  },
  lienTexte: { color: '#fff', fontWeight: '700', fontSize: 15 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: { borderWidth: 1, borderColor: couleurs.bordure, backgroundColor: couleurs.carte, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  puceTexte: { fontSize: 14, fontWeight: '600', color: couleurs.texte },
  tableau: { backgroundColor: couleurs.carte, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 4 },
  ligneTableau: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: couleurs.bordure },
  valeur: { fontSize: 15, fontWeight: '600', color: couleurs.texte, flexShrink: 1, textAlign: 'right' },
});
