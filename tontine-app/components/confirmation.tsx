import React, { createContext, useCallback, useContext, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { couleurs } from '@/constants/theme';

interface Demande {
  titre: string;
  message: string;
  libelleConfirmer?: string;
  danger?: boolean;
  action?: () => void;
  /** Simple information : un seul bouton « OK ». */
  info?: boolean;
}

type Demander = (d: Demande) => void;

const ConfirmationContext = createContext<Demander>(() => {});

/** Boîte de dialogue intégrée à l'app : même rendu sur iOS, Android et web. */
export function ConfirmationProvider({ children }: { children: React.ReactNode }) {
  const [demande, setDemande] = useState<Demande | null>(null);
  const fermer = () => setDemande(null);
  const demander = useCallback<Demander>((d) => setDemande(d), []);

  return (
    <ConfirmationContext.Provider value={demander}>
      {children}
      <Modal visible={demande !== null} transparent animationType="fade" onRequestClose={fermer}>
        <View style={styles.fond}>
          {/* Fond cliquable séparé de la boîte : pas de zones tactiles imbriquées (elles bloquent les boutons au toucher). */}
          <Pressable style={StyleSheet.absoluteFill} onPress={fermer} accessibilityLabel="Fermer" />
          <View style={styles.boite}>
            <Text style={styles.titre}>{demande?.titre}</Text>
            <Text style={styles.message}>{demande?.message}</Text>
            <View style={styles.boutons}>
              {!demande?.info && (
                <Pressable onPress={fermer} style={[styles.bouton, styles.annuler]} accessibilityRole="button">
                  <Text style={styles.annulerTexte}>Annuler</Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const action = demande?.action;
                  fermer();
                  action?.();
                }}
                style={[styles.bouton, { backgroundColor: demande?.danger ? couleurs.danger : couleurs.primaire }]}
              >
                <Text style={styles.confirmerTexte}>{demande?.info ? 'OK' : (demande?.libelleConfirmer ?? 'Confirmer')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ConfirmationContext.Provider>
  );
}

export function useConfirmation(): Demander {
  return useContext(ConfirmationContext);
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  boite: { backgroundColor: couleurs.carte, borderRadius: 16, padding: 20, width: '100%', maxWidth: 420, gap: 10 },
  titre: { fontSize: 18, fontWeight: '700', color: couleurs.texte },
  message: { fontSize: 15, color: couleurs.texteSecondaire, lineHeight: 21 },
  boutons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  bouton: { borderRadius: 10, paddingVertical: 11, paddingHorizontal: 18, minHeight: 44, justifyContent: 'center' },
  annuler: { backgroundColor: couleurs.bordure },
  annulerTexte: { color: couleurs.texte, fontWeight: '600', fontSize: 15 },
  confirmerTexte: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
