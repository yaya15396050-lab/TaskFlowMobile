import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, Alert, ActivityIndicator, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

const PRIORITIES = [
  { label: 'Basse', value: 'low' },
  { label: 'Normale', value: 'medium' },
  { label: 'Haute', value: 'high' }
];

export default function CreateTaskScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [projects, setProjects] = useState<any[]>([]);
  const [collaborators, setCollaborators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    project_id: '',
    due_date: new Date(),
    priority: 'medium',
    assignee_id: '',
    send_email: true,
    send_sms: false,
    send_whatsapp: false
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [modalType, setModalType] = useState<null | 'project' | 'priority' | 'assignee'>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, collabsRes] = await Promise.all([
          api.get('/getAlldiligences'),
          api.get('/employees')
        ]);
        setProjects(projectsRes.data.data || projectsRes.data || []);
        setCollaborators(collabsRes.data.data || collabsRes.data || []);
      } catch (error) {
        console.error('Erreur chargement donnees creation tache:', error);
        Alert.alert('Erreur', 'Impossible de charger les options.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleCreate = async () => {
    if (!form.title) {
       Alert.alert('Erreur', 'Veuillez remplir le sujet / titre.');
       return;
    }

    setSubmitting(true);
    try {
      const payload = {
        heading: form.title,
        description: form.description,
        priority: form.priority,
        due_date: form.due_date.toISOString().split('T')[0],
        project_id: form.project_id ? Number(form.project_id) : null,
        assignees: form.assignee_id ? [Number(form.assignee_id)] : [],
        send_email: form.send_email ? 1 : 0,
        send_sms: form.send_sms ? 1 : 0,
        send_whatsapp: form.send_whatsapp ? 1 : 0
      };

      await api.post('/tasks', payload);
      Alert.alert('Succès', 'Tâche créée avec succès !', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error('Erreur creation tache:', error.response?.data || error.message);
      Alert.alert('Erreur', 'Impossible de créer la tâche.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderModalContent = () => {
    if (modalType === 'project') {
      return (
        <FlatList
          data={projects}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.optionItem} 
              onPress={() => { setForm({ ...form, project_id: String(item.id) }); setModalType(null); }}
            >
              <Text style={[styles.optionText, { color: themeColors.text }]}>{item.project_name || item.name}</Text>
              {form.project_id === String(item.id) && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
            </TouchableOpacity>
          )}
        />
      );
    }
    if (modalType === 'priority') {
      return (
        <FlatList
          data={PRIORITIES}
          keyExtractor={(item) => item.value}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.optionItem} 
              onPress={() => { setForm({ ...form, priority: item.value }); setModalType(null); }}
            >
              <Text style={[styles.optionText, { color: themeColors.text }]}>{item.label}</Text>
              {form.priority === item.value && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
            </TouchableOpacity>
          )}
        />
      );
    }
    if (modalType === 'assignee') {
      return (
        <FlatList
          data={collaborators}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => {
            const initial = (item.name || '').substring(0, 2).toUpperCase();
            return (
              <TouchableOpacity 
                style={styles.optionItem} 
                onPress={() => { setForm({ ...form, assignee_id: String(item.id) }); setModalType(null); }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={styles.miniAvatar}><Text style={styles.miniAvatarText}>{initial}</Text></View>
                  <Text style={[styles.optionText, { color: themeColors.text }]}>{item.name}</Text>
                </View>
                {form.assignee_id === String(item.id) && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
              </TouchableOpacity>
            );
          }}
        />
      );
    }
    return null;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  const selectedProject = projects.find(p => String(p.id) === form.project_id);
  const selectedAssignee = collaborators.find(c => String(c.id) === form.assignee_id);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nouvelle Tâche</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Informations</Text>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>
            Titre de la tâche *
          </Text>
          <TextInput 
            style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
            placeholder="Ex: Réviser les statuts"
            placeholderTextColor="#666"
            value={form.title}
            onChangeText={(t) => setForm({...form, title: t})}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Diligence / Projet</Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => setModalType('project')}
          >
            <Text style={[styles.selectText, { color: form.project_id ? themeColors.text : '#666' }]}>
              {selectedProject ? (selectedProject.project_name || selectedProject.name) : 'Sélectionner une diligence / projet'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Échéance</Text>
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.selectText, { color: themeColors.text }]}>
                {form.due_date.toLocaleDateString('fr-FR')}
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
                {PRIORITIES.find(p => p.value === form.priority)?.label || 'Normale'}
              </Text>
              <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={form.due_date}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) setForm(prev => ({ ...prev, due_date: date }));
            }}
          />
        )}

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Assigner à</Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => setModalType('assignee')}
          >
            <Text style={[styles.selectText, { color: form.assignee_id ? themeColors.text : '#666' }]}>
              {selectedAssignee ? selectedAssignee.name : 'Choisir un collaborateur'}
            </Text>
            <Ionicons name="people-outline" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionSubtitle, { color: themeColors.text, marginTop: 10, marginBottom: 15 }]}>Canaux de Notification</Text>
        
        <View style={styles.switchRow}>
          <Switch 
            value={form.send_email}
            onValueChange={(v) => setForm({...form, send_email: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.send_email ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par E-mail (actif)</Text>
        </View>

        <View style={styles.switchRow}>
          <Switch 
            value={form.send_sms}
            onValueChange={(v) => setForm({...form, send_sms: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.send_sms ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par SMS (non configuré)</Text>
        </View>

        <View style={styles.switchRow}>
          <Switch 
            value={form.send_whatsapp}
            onValueChange={(v) => setForm({...form, send_whatsapp: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.send_whatsapp ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>Notifier par WhatsApp (non configuré)</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Description / Notes</Text>
          <TextInput 
            style={[styles.input, { height: 100, textAlignVertical: 'top', borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
            placeholder="Détails supplémentaires..."
            placeholderTextColor="#666"
            multiline
            numberOfLines={4}
            value={form.description}
            onChangeText={(t) => setForm({...form, description: t})}
          />
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]} 
          onPress={handleCreate}
          disabled={submitting}
        >
          {submitting ? <ActivityIndicator color="#000" /> : <Text style={styles.submitBtnText}>Créer la tâche</Text>}
        </TouchableOpacity>

      </ScrollView>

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
            {renderModalContent()}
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
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  content: { padding: 24, paddingBottom: 100 },
  sectionTitle: { fontSize: 20, fontWeight: '800', marginBottom: 20 },
  sectionSubtitle: { fontSize: 15, fontWeight: '700' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  required: { color: '#e74c3c' },
  input: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15, fontWeight: '500' },
  selectBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 10 },
  switchLabel: { fontSize: 14, fontWeight: '500' },
  submitBtn: { backgroundColor: '#FFCC00', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  submitBtnText: { color: '#000', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  optionText: { fontSize: 16, fontWeight: '500' },
  miniAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  miniAvatarText: { fontSize: 10, fontWeight: '800', color: '#666' }
});
