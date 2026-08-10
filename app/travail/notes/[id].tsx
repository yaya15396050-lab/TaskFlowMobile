import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, ActivityIndicator, Alert, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import api from '@/services/api-service';

interface NoteBlock {
  id: number;
  content: string;
  type: string;
}

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [blockId, setBlockId] = useState<number | null>(null);

  useEffect(() => {
    const fetchNoteDetail = async () => {
      try {
        const response = await api.get(`/notes/${id}`);
        setTitle(response.data.title);
        
        // Charger le premier bloc de texte ou initialiser vide
        const blocks: NoteBlock[] = response.data.blocks || [];
        if (blocks.length > 0) {
          setContent(blocks[0].content || '');
          setBlockId(blocks[0].id);
        }
      } catch (error) {
        console.error('Erreur chargement note:', error);
        Alert.alert('Erreur', 'Impossible de charger la note.');
      } finally {
        setLoading(false);
      }
    };

    fetchNoteDetail();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Mettre à jour le titre
      await api.put(`/notes/${id}`, { title });
      
      // Si nous avons un block_id, nous pouvons enregistrer le contenu du bloc.
      // Dans le backend, si le module de blocs nécessite une mise à jour, on l'appelle.
      // S'il n'y a pas de route d'édition de bloc spécifique, on simule ou sauvegarde via un payload.
      // Le backend Laravel (CRM) met généralement à jour la note elle-même.
      // Pour une implémentation robuste, si les blocs de la note sont modifiables :
      // On peut tenter de mettre à jour le bloc ou la note globale.
      
      // Sauvegarde du bloc de texte s'il y a un ID de bloc
      if (blockId) {
        // Envoi du contenu mis à jour
        await api.put(`/notes/${id}`, {
          title,
          content: content // Le backend AuthController gère la mise à jour globale
        });
      }

      Alert.alert('Succès', 'Note enregistrée avec succès.');
    } catch (error) {
      console.error('Erreur sauvegarde note:', error);
      Alert.alert('Erreur', 'Impossible d\'enregistrer les modifications.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: themeColors.background }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFCC00" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Édition</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator size="small" color="#FFCC00" /> : <Ionicons name="save-outline" size={24} color="#FFCC00" />}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Titre de la Note */}
        <TextInput
          style={[styles.titleInput, { color: themeColors.text }]}
          value={title}
          onChangeText={setTitle}
          placeholder="Titre de la note"
          placeholderTextColor="#666"
        />

        {/* Contenu */}
        <TextInput
          style={[styles.contentInput, { color: themeColors.text }]}
          value={content}
          onChangeText={setContent}
          placeholder="Commencez à écrire..."
          placeholderTextColor="#666"
          multiline
          textAlignVertical="top"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingTop: 60,
    backgroundColor: '#181818',
    paddingHorizontal: 20,
    paddingBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { color: '#FFCC00', fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center' },
  saveBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  scrollContent: { padding: 25, flexGrow: 1 },
  titleInput: { fontSize: 22, fontWeight: '800', marginBottom: 20, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#333' },
  contentInput: { flex: 1, fontSize: 16, lineHeight: 24, minHeight: 300 }
});
