import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import api from '@/services/api-service';

interface Note {
  id: number;
  title: string;
  icon?: string;
  is_folder: boolean;
  is_private: boolean;
  parent_id?: number | null;
  updated_at: string;
}

export default function NotesListScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Navigation dans les dossiers
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [folderHistory, setFolderHistory] = useState<number[]>([]);

  // Modal de création
  const [modalVisible, setModalVisible] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [isFolder, setIsFolder] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const response = await api.get('/notes');
      setNotes(response.data || []);
    } catch (error: any) {
      console.error('Erreur chargement notes:', error);
      Alert.alert('Erreur', 'Impossible de récupérer vos notes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleCreate = async () => {
    if (!noteTitle.trim()) {
      Alert.alert('Erreur', 'Le titre ne peut pas être vide.');
      return;
    }

    setCreating(true);
    try {
      const response = await api.post('/notes', {
        title: noteTitle,
        is_folder: isFolder,
        is_private: isPrivate,
        parent_id: currentFolderId,
        icon: isFolder ? 'Folder' : 'FileText'
      });

      if (response.data.status === 'success') {
        setModalVisible(false);
        setNoteTitle('');
        setIsFolder(false);
        setIsPrivate(false);
        fetchNotes();
      }
    } catch (error: any) {
      console.error('Erreur création note:', error);
      Alert.alert('Erreur', 'Impossible de créer la note/dossier.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (id: number, title: string) => {
    Alert.alert('Supprimer', `Voulez-vous vraiment supprimer "${title}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/notes/${id}`);
            fetchNotes();
          } catch (error) {
            Alert.alert('Erreur', 'Impossible de supprimer cet élément.');
          }
        }
      }
    ]);
  };

  const handlePressItem = (item: Note) => {
    if (item.is_folder) {
      setFolderHistory([...folderHistory, currentFolderId].filter(id => id !== null) as number[]);
      setCurrentFolderId(item.id);
    } else {
      router.push(`/travail/notes/${item.id}`);
    }
  };

  const handleBackFolder = () => {
    const historyCopy = [...folderHistory];
    const prev = historyCopy.pop() ?? null;
    setFolderHistory(historyCopy);
    setCurrentFolderId(prev);
  };

  // Filtrer les éléments par dossier actuel + recherche
  const displayedNotes = notes.filter(note => {
    const matchesFolder = note.parent_id === currentFolderId;
    const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  const renderNoteItem = ({ item }: { item: Note }) => {
    return (
      <View style={[styles.card, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
        <TouchableOpacity style={styles.cardContent} onPress={() => handlePressItem(item)} activeOpacity={0.7}>
          <View style={[styles.iconContainer, { backgroundColor: item.is_folder ? '#f39c1220' : '#3498db20' }]}>
            <Ionicons
              name={item.is_folder ? 'folder' : 'document-text'}
              size={24}
              color={item.is_folder ? '#f39c12' : '#3498db'}
            />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={1}>{item.title}</Text>
            <View style={styles.metaRow}>
              {item.is_private && (
                <View style={styles.privateBadge}>
                  <Ionicons name="lock-closed" size={10} color="#e74c3c" />
                  <Text style={styles.privateText}>Privé</Text>
                </View>
              )}
              <Text style={[styles.metaText, { color: themeColors.textSecondary }]}>
                Modifié le {new Date(item.updated_at).toLocaleDateString('fr-FR')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id, item.title)}>
          <Ionicons name="trash-outline" size={18} color="#e74c3c" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => currentFolderId !== null ? handleBackFolder() : router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {currentFolderId !== null ? 'Dossier' : 'Mes Notes'}
          </Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={28} color="#FFCC00" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#888" />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une note..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FFCC00" />
        </View>
      ) : (
        <FlatList
          data={displayedNotes}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderNoteItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <Ionicons name="document-text-outline" size={48} color={themeColors.textSecondary} />
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>Aucun élément ici</Text>
            </View>
          }
        />
      )}

      {/* Modal Création */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <Text style={[styles.modalTitle, { color: themeColors.text }]}>Nouveau document</Text>
            
            <TextInput
              style={[styles.input, { color: themeColors.text, borderColor: themeColors.border }]}
              placeholder="Titre"
              placeholderTextColor="#888"
              value={noteTitle}
              onChangeText={setNoteTitle}
            />

            <View style={styles.switchRow}>
              <Text style={{ color: themeColors.text, fontWeight: '600' }}>Créer un dossier</Text>
              <Switch value={isFolder} onValueChange={setIsFolder} trackColor={{ true: '#FFCC00' }} />
            </View>

            <View style={styles.switchRow}>
              <Text style={{ color: themeColors.text, fontWeight: '600' }}>Note privée</Text>
              <Switch value={isPrivate} onValueChange={setIsPrivate} trackColor={{ true: '#FFCC00' }} />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleCreate} disabled={creating}>
                {creating ? <ActivityIndicator color="#000" /> : <Text style={styles.submitText}>Créer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 60,
    backgroundColor: '#181818',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { color: '#FFCC00', fontSize: 20, fontWeight: '900' },
  addBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  searchBar: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    paddingHorizontal: 15,
    height: 44,
  },
  searchInput: { flex: 1, color: '#FFF', marginLeft: 10, fontSize: 16 },
  list: { padding: 20, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  iconContainer: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  textContainer: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privateBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e74c3c15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 3 },
  privateText: { color: '#e74c3c', fontSize: 10, fontWeight: '800' },
  metaText: { fontSize: 11, fontWeight: '500' },
  deleteBtn: { padding: 10 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100, gap: 15 },
  emptyText: { fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 25 },
  modalContent: { borderRadius: 24, padding: 24, gap: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15, marginTop: 10 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 20 },
  cancelText: { color: '#999', fontSize: 16, fontWeight: '700' },
  submitBtn: { backgroundColor: '#FFCC00', paddingVertical: 10, paddingHorizontal: 24, borderRadius: 12 },
  submitText: { color: '#000', fontSize: 16, fontWeight: '700' }
});
