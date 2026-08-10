import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Modal, FlatList, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { usePermissions } from '@/hooks/use-permissions';

const PRIORITIES = [
  { label: 'Basse', value: 'low' },
  { label: 'Normale', value: 'medium' },
  { label: 'Haute', value: 'high' }
];

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const { can, isAdmin } = usePermissions();
  const canEdit = isAdmin() || can('edit_tasks');
  const canDelete = isAdmin() || can('delete_tasks');
  const canManage = canEdit || canDelete;

  // States for Edit Mode
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    heading: '',
    description: '',
    priority: 'medium',
    due_date: new Date(),
    status: 'incomplete',
    send_email: true,
    send_sms: false,
    send_whatsapp: false
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [modalType, setModalType] = useState<null | 'priority'>(null);

  const fetchTaskDetails = async () => {
    try {
      const response = await api.get(`/tasks/${id}`);
      setTask(response.data);
      // Populate edit form
      setEditForm({
        heading: response.data.heading || '',
        description: response.data.description || '',
        priority: response.data.priority || 'medium',
        due_date: response.data.due_date ? new Date(response.data.due_date) : new Date(),
        status: response.data.status || 'incomplete',
        send_email: response.data.send_email !== 0,
        send_sms: response.data.send_sms === 1,
        send_whatsapp: response.data.send_whatsapp === 1
      });
    } catch (error) {
      console.error('Erreur chargement détails tâche:', error);
      Alert.alert('Erreur', 'Impossible de récupérer les détails de la tâche.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
  }, [id]);

  const handleDelete = () => {
    Alert.alert(
      'Confirmation de suppression',
      'Voulez-vous vraiment supprimer cette tâche ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await api.delete(`/tasks/${id}`);
              Alert.alert('Succès', 'La tâche a été supprimée.');
              router.back();
            } catch (error) {
              console.error('Erreur suppression tâche:', error);
              Alert.alert('Erreur', 'Impossible de supprimer la tâche.');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
  };

  const handleUpdate = async () => {
    if (!editForm.heading.trim()) {
      Alert.alert('Erreur', 'Le sujet/titre est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        heading: editForm.heading,
        description: editForm.description,
        priority: editForm.priority,
        due_date: editForm.due_date.toISOString().split('T')[0],
        status: editForm.status,
        send_email: editForm.send_email ? 1 : 0,
        send_sms: editForm.send_sms ? 1 : 0,
        send_whatsapp: editForm.send_whatsapp ? 1 : 0
      };
      await api.put(`/tasks/${id}`, payload);
      Alert.alert('Succès', 'La tâche a été mise à jour.');
      setIsEditing(false);
      fetchTaskDetails();
    } catch (error) {
      console.error('Erreur mise à jour tâche:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour la tâche.');
    } finally {
      setSaving(false);
    }
  };

  const handleActionsMenu = () => {
    const options: any[] = [];
    if (canEdit) {
      options.push({ text: 'Modifier la tâche', onPress: () => setIsEditing(true) });
    }
    if (canDelete) {
      options.push({ text: 'Supprimer la tâche', style: 'destructive', onPress: handleDelete });
    }
    options.push({ text: 'Annuler', style: 'cancel' });

    Alert.alert(
      'Actions de la Tâche',
      'Choisissez une action à effectuer.',
      options
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Ionicons name="alert-circle-outline" size={60} color={themeColors.textSecondary} />
        <Text style={{ color: themeColors.textSecondary, marginTop: 12, fontSize: 16 }}>Tâche introuvable</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20, padding: 15, backgroundColor: '#FFCC00', borderRadius: 15 }}>
          <Text style={{ fontWeight: '800' }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const getPriorityColor = (prio: string) => {
    switch (prio?.toLowerCase()) {
      case 'high':
      case 'urgente':
        return '#e74c3c';
      case 'medium':
      case 'moyenne':
        return '#e67e22';
      default:
        return '#2ecc71';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => isEditing ? setIsEditing(false) : router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditing ? 'Modifier la Tâche' : 'Détails de la Tâche'}</Text>
          {!isEditing ? (
            canManage ? (
              <TouchableOpacity onPress={handleActionsMenu} style={styles.actionBtn}>
                {deleting ? <ActivityIndicator size="small" color="#FFCC00" /> : <Ionicons name="ellipsis-vertical" size={24} color="#FFCC00" />}
              </TouchableOpacity>
            ) : (
              <View style={{ width: 40 }} />
            )
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>
      </View>

      {isEditing ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Modifier les informations</Text>

          {/* Titre */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Titre de la tâche *</Text>
            <TextInput 
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="Sujet..."
              placeholderTextColor="#666"
              value={editForm.heading}
              onChangeText={(t) => setEditForm({...editForm, heading: t})}
            />
          </View>

          {/* Priorité et Échéance */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Échéance</Text>
              <TouchableOpacity 
                style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[styles.selectText, { color: themeColors.text }]}>
                  {editForm.due_date.toLocaleDateString('fr-FR')}
                </Text>
                <Ionicons name="calendar-outline" size={18} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Priorité</Text>
              <TouchableOpacity 
                  style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                  onPress={() => setModalType('priority')}
              >
                <Text style={[styles.selectText, { color: themeColors.text }]}>
                  {PRIORITIES.find(p => p.value === editForm.priority)?.label || 'Normale'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={editForm.due_date}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowDatePicker(false);
                if (date) setEditForm(prev => ({ ...prev, due_date: date }));
              }}
            />
          )}

          {/* Statut (Incomplète / Terminée) */}
          <View style={styles.switchRow}>
            <Switch 
              value={editForm.status === 'completed'}
              onValueChange={(v) => setEditForm({...editForm, status: v ? 'completed' : 'incomplete'})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.status === 'completed' ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>
              Marquer comme terminée
            </Text>
          </View>

          {/* Notifications */}
          <Text style={[styles.sectionSubtitle, { color: themeColors.text, marginTop: 10, marginBottom: 15 }]}>Canaux de Notification</Text>
          
          <View style={styles.switchRow}>
            <Switch 
              value={editForm.send_email}
              onValueChange={(v) => setEditForm({...editForm, send_email: v})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.send_email ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par E-mail (actif)</Text>
          </View>

          <View style={styles.switchRow}>
            <Switch 
              value={editForm.send_sms}
              onValueChange={(v) => setEditForm({...editForm, send_sms: v})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.send_sms ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par SMS (non configuré)</Text>
          </View>

          <View style={styles.switchRow}>
            <Switch 
              value={editForm.send_whatsapp}
              onValueChange={(v) => setEditForm({...editForm, send_whatsapp: v})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.send_whatsapp ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par WhatsApp (non configuré)</Text>
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Description / Notes</Text>
            <TextInput 
              style={[styles.input, { height: 120, textAlignVertical: 'top', borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="Détails..."
              placeholderTextColor="#666"
              multiline
              numberOfLines={4}
              value={editForm.description}
              onChangeText={(t) => setEditForm({...editForm, description: t})}
            />
          </View>

          <TouchableOpacity 
            style={[styles.submitBtn, saving && { opacity: 0.7 }]} 
            onPress={handleUpdate}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color="#000" /> : <Text style={styles.submitBtnText}>Enregistrer</Text>}
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Title Card */}
          <View style={[styles.card, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
            <View style={styles.badgeRow}>
              <View style={[styles.badge, { backgroundColor: getPriorityColor(task.priority) + '22' }]}>
                <Text style={[styles.badgeText, { color: getPriorityColor(task.priority) }]}>
                  {task.priority || 'Normale'}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: task.status === 'completed' ? '#2ecc7122' : '#f1c40f22' }]}>
                <Text style={[styles.badgeText, { color: task.status === 'completed' ? '#2ecc71' : '#f1c40f' }]}>
                  {task.status === 'completed' ? 'Terminée' : 'En cours'}
                </Text>
              </View>
            </View>
            
            <Text style={[styles.taskHeading, { color: themeColors.text }]}>{task.heading}</Text>
            
            {task.project && (
              <View style={styles.projectRow}>
                <Ionicons name="folder-open-outline" size={16} color="#FFCC00" />
                <Text style={[styles.projectName, { color: themeColors.textSecondary }]}>
                  Projet : {task.project.project_name || task.project.name}
                </Text>
              </View>
            )}
          </View>

          {/* Info Card */}
          <View style={[styles.card, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border, marginTop: 20 }]}>
            <Text style={styles.sectionTitle}>Informations</Text>
            
            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={20} color="#FFCC00" />
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>Date limite d'échéance</Text>
                <Text style={[styles.infoValue, { color: themeColors.text }]}>
                  {task.due_date || 'Pas de date limite'}
                </Text>
              </View>
            </View>

            {task.users && task.users.length > 0 && (
              <View style={styles.infoItem}>
                <Ionicons name="people-outline" size={20} color="#FFCC00" />
                <View style={styles.infoTextWrapper}>
                  <Text style={styles.infoLabel}>Assigné à</Text>
                  <Text style={[styles.infoValue, { color: themeColors.text }]}>
                    {task.users.map((u: any) => u.name).join(', ')}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Description Card */}
          {task.description && (
            <View style={[styles.card, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border, marginTop: 20 }]}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={[styles.descriptionText, { color: themeColors.text }]}>{task.description}</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* Modal Universelle pour les sélections */}
      <Modal visible={modalType !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Sélectionner</Text>
              <TouchableOpacity onPress={() => setModalType(null)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            {modalType === 'priority' && (
              <FlatList
                data={PRIORITIES}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.optionItem} 
                    onPress={() => { setEditForm({ ...editForm, priority: item.value }); setModalType(null); }}
                  >
                    <Text style={[styles.optionText, { color: themeColors.text }]}>{item.label}</Text>
                    {editForm.priority === item.value && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 55, paddingHorizontal: 20, paddingBottom: 25, borderBottomLeftRadius: 35, borderBottomRightRadius: 35, elevation: 5, zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 5, marginLeft: -5 },
  actionBtn: { padding: 5, marginRight: -5, width: 40, alignItems: 'flex-end', justifyContent: 'center' },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  content: { padding: 20, paddingBottom: 50 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, elevation: 2 },
  badgeRow: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  taskHeading: { fontSize: 20, fontWeight: '900', marginBottom: 15 },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  projectName: { fontSize: 14, fontWeight: '600' },
  sectionTitle: { color: '#FFCC00', fontSize: 13, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 20 },
  sectionSubtitle: { fontSize: 15, fontWeight: '700' },
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 15 },
  infoTextWrapper: { flex: 1 },
  infoLabel: { color: '#888', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  infoValue: { fontSize: 15, fontWeight: '600' },
  descriptionText: { fontSize: 15, lineHeight: 22, fontWeight: '500' },

  // Edit form styles
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15, fontWeight: '500' },
  selectBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 25, marginTop: -5, gap: 10 },
  switchLabel: { fontSize: 14, fontWeight: '500' },
  submitBtn: { backgroundColor: '#FFCC00', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  submitBtnText: { color: '#000', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  optionText: { fontSize: 16, fontWeight: '500' }
});
