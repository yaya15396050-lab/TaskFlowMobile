import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, Alert, Linking, TextInput, Modal, FlatList, Switch } from 'react-native';
import api from '@/services/api-service';

const TABS = ['Aperçu', 'Tâches', 'Factures', 'Fichiers', 'Activité'];
const STATUSES = ['en cours', 'terminée', 'en attente', 'annulé'];

export default function DiligenceDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];
  
  const [activeTab, setActiveTab] = useState('Aperçu');
  const [diligence, setDiligence] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit Mode States
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    project_name: '',
    status: 'en cours',
    completion_percent: '0',
    project_summary: '',
    send_email: true,
    send_sms: false,
    send_whatsapp: false
  });
  const [showStatusModal, setShowStatusModal] = useState(false);

  const fetchDiligenceDetails = async () => {
    try {
      const response = await api.get(`/projects/${id}`);
      setDiligence(response.data);
      setEditForm({
        project_name: response.data.project_name || '',
        status: response.data.status || 'en cours',
        completion_percent: String(response.data.completion_percent || 0),
        project_summary: response.data.project_summary || '',
        send_email: response.data.send_email !== 0,
        send_sms: response.data.send_sms === 1,
        send_whatsapp: response.data.send_whatsapp === 1
      });
    } catch (error) {
      console.error('Erreur chargement diligence:', error);
      Alert.alert('Erreur', 'Impossible de récupérer les détails de la diligence.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiligenceDetails();
  }, [id]);

  const handleUpdate = async () => {
    if (!editForm.project_name.trim()) {
      Alert.alert('Erreur', 'Le nom de la diligence est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        project_name: editForm.project_name,
        status: editForm.status,
        completion_percent: Number(editForm.completion_percent),
        project_summary: editForm.project_summary,
        start_date: diligence.start_date,
        deadline: diligence.deadline,
        send_email: editForm.send_email ? 1 : 0,
        send_sms: editForm.send_sms ? 1 : 0,
        send_whatsapp: editForm.send_whatsapp ? 1 : 0
      };
      await api.put(`/projects/${id}`, payload);
      Alert.alert('Succès', 'La diligence a été mise à jour.');
      setIsEditing(false);
      fetchDiligenceDetails();
    } catch (error) {
      console.error('Erreur mise à jour diligence:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour la diligence.');
    } finally {
      setSaving(false);
    }
  };

  const handleWhatsApp = () => {
    if (diligence?.client?.mobile) {
      Linking.openURL(`whatsapp://send?phone=${diligence.client.mobile}`);
    } else {
      Alert.alert('Info', 'Aucun numéro WhatsApp associé.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  if (!diligence) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Ionicons name="alert-circle-outline" size={60} color={themeColors.textSecondary} />
        <Text style={{ color: themeColors.textSecondary, marginTop: 12, fontSize: 16 }}>Diligence introuvable</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20, padding: 15, backgroundColor: '#FFCC00', borderRadius: 15 }}>
          <Text style={{ fontWeight: '800' }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderContent = () => {
    if (activeTab === 'Aperçu') {
      const clientInitial = (diligence.client?.name || 'CL').substring(0, 2).toUpperCase();
      return (
        <>
          {/* Progress Card */}
          <View style={[styles.mainCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
            <View style={styles.cardRow}>
              <View>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Statut</Text>
                <View style={styles.statusBadge}>
                  <View style={[styles.statusDot, { backgroundColor: diligence.status === 'finished' || diligence.status === 'completed' || diligence.status === 'terminée' ? '#679C0D' : '#3498db' }]} />
                  <Text style={styles.statusText}>{(diligence.status || 'En cours').toUpperCase()}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Progression</Text>
                <Text style={[styles.progressVal, { color: themeColors.text }]}>
                  {diligence.completion_percent || 0}%
                </Text>
              </View>
            </View>

            <View style={styles.dateRow}>
              <View style={styles.dateBox}>
                <Ionicons name="calendar-outline" size={16} color={themeColors.textSecondary} />
                <View>
                  <Text style={styles.dateLabel}>Début</Text>
                  <Text style={styles.dateText}>{diligence.start_date || 'N/A'}</Text>
                </View>
              </View>
              <View style={styles.dateBox}>
                <Ionicons name="flag-outline" size={16} color="#e74c3c" />
                <View>
                  <Text style={styles.dateLabel}>Limite</Text>
                  <Text style={styles.dateText}>{diligence.deadline || 'Aucune'}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Client Card */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Client</Text>
          </View>
          <View style={[styles.clientCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
            <View style={styles.clientInfo}>
              <View style={styles.avatarLarge}>
                <Text style={styles.avatarText}>{clientInitial}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.clientName, { color: themeColors.text }]}>{diligence.client?.name || 'N/A'}</Text>
                <Text style={[styles.clientCompany, { color: themeColors.textSecondary }]}>{diligence.client?.company_name || 'Individuel'}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.msgBtn} onPress={handleWhatsApp}>
              <Ionicons name="logo-whatsapp" size={18} color="#FFF" />
              <Text style={styles.msgBtnText}>Message WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {/* Members / Collaborateurs */}
          {diligence.members && diligence.members.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Collaborateurs</Text>
              </View>
              <View style={[styles.clientCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
                {diligence.members.map((m: any, idx: number) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
                    <Ionicons name="person-circle-outline" size={24} color="#FFCC00" />
                    <Text style={{ color: themeColors.text, fontWeight: '600' }}>{m.name}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Summary / Description */}
          {diligence.project_summary && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Description</Text>
              </View>
              <View style={[styles.clientCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border, padding: 15 }]}>
                <Text style={{ color: themeColors.text, lineHeight: 20 }}>{diligence.project_summary}</Text>
              </View>
            </>
          )}
        </>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons name="construct-outline" size={48} color={themeColors.textSecondary} />
        <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
          Cette section "{activeTab}" est bientôt disponible.
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header Dark */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => isEditing ? setIsEditing(false) : router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFCC00" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {isEditing ? 'Modifier la Diligence' : diligence.project_name}
          </Text>
          <Text style={styles.headerSub}>{diligence.category_name || 'Diligences'} • ID: {id}</Text>
        </View>
        {!isEditing && (
          <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editBtn}>
            <Ionicons name="create-outline" size={24} color="#FFCC00" />
          </TouchableOpacity>
        )}
      </View>

      {isEditing ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, { color: themeColors.text, marginTop: 10 }]}>Modifier les détails</Text>

          {/* Nom */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Nom de la diligence *</Text>
            <TextInput 
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              value={editForm.project_name}
              onChangeText={(t) => setEditForm({...editForm, project_name: t})}
            />
          </View>

          {/* Progression */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Progression (%)</Text>
            <TextInput 
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              keyboardType="numeric"
              value={editForm.completion_percent}
              onChangeText={(t) => setEditForm({...editForm, completion_percent: t})}
            />
          </View>

          {/* Statut */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Statut</Text>
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => setShowStatusModal(true)}
            >
              <Text style={[styles.selectText, { color: themeColors.text }]}>
                {editForm.status.toUpperCase()}
              </Text>
              <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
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
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par E-mail (actif)</Text>
          </View>

          <View style={styles.switchRow}>
            <Switch 
              value={editForm.send_sms}
              onValueChange={(v) => setEditForm({...editForm, send_sms: v})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.send_sms ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par SMS (non configuré)</Text>
          </View>

          <View style={styles.switchRow}>
            <Switch 
              value={editForm.send_whatsapp}
              onValueChange={(v) => setEditForm({...editForm, send_whatsapp: v})}
              trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
              thumbColor={editForm.send_whatsapp ? '#FFCC00' : '#f4f3f4'}
            />
            <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par WhatsApp (non configuré)</Text>
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Description</Text>
            <TextInput 
              style={[styles.input, { height: 100, textAlignVertical: 'top', borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              multiline
              numberOfLines={4}
              value={editForm.project_summary}
              onChangeText={(t) => setEditForm({...editForm, project_summary: t})}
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
        <>
          {/* Tabs Menu */}
          <View style={styles.tabsWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
              {TABS.map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setActiveTab(tab)}
                  style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
                >
                  <Text style={[styles.tabText, { color: activeTab === tab ? '#FFCC00' : '#888' }]}>{tab}</Text>
                  {activeTab === tab && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {renderContent()}
          </ScrollView>
        </>
      )}

      {/* Modal pour le statut */}
      <Modal visible={showStatusModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Sélectionner un statut</Text>
              <TouchableOpacity onPress={() => setShowStatusModal(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={STATUSES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.optionItem} 
                  onPress={() => { setEditForm({ ...editForm, status: item }); setShowStatusModal(false); }}
                >
                  <Text style={[styles.optionText, { color: themeColors.text }]}>{item.toUpperCase()}</Text>
                  {editForm.status === item && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
                </TouchableOpacity>
              )}
            />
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
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#181818',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  editBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', flex: 1 },
  headerSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600' },
  tabsWrapper: { backgroundColor: '#181818', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  tabsScroll: { paddingHorizontal: 20 },
  tabItem: { paddingVertical: 15, paddingHorizontal: 15, marginRight: 10, position: 'relative' },
  tabItemActive: {},
  tabText: { fontSize: 14, fontWeight: '700' },
  tabIndicator: { position: 'absolute', bottom: 0, left: 15, right: 15, height: 3, backgroundColor: '#FFCC00', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  content: { padding: 20, paddingBottom: 40 },
  mainCard: { borderRadius: 24, padding: 20, borderWidth: 1, marginBottom: 10 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  label: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 5 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0fdf4', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 10, fontWeight: '900', color: '#166534' },
  progressVal: { fontSize: 24, fontWeight: '900' },
  dateRow: { flexDirection: 'row', gap: 20, paddingTop: 15, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)' },
  dateBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  dateLabel: { fontSize: 11, color: '#888', fontWeight: '600' },
  dateText: { fontSize: 13, fontWeight: '700' },
  sectionHeader: { marginTop: 20, marginBottom: 15, marginLeft: 5 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionSubtitle: { fontSize: 15, fontWeight: '700' },
  clientCard: { borderRadius: 24, padding: 20, borderWidth: 1, marginBottom: 10 },
  clientInfo: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 20 },
  avatarLarge: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFCC00', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: '900', color: '#000' },
  clientName: { fontSize: 17, fontWeight: '800' },
  clientCompany: { fontSize: 13, fontWeight: '600' },
  msgBtn: { backgroundColor: '#25D366', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 15, gap: 8 },
  msgBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyText: { textAlign: 'center', marginTop: 15, fontSize: 14, fontWeight: '600', opacity: 0.6 },

  // Edit Form Styles
  inputGroup: { marginBottom: 20 },
  input: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15, fontWeight: '500' },
  selectBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 15, fontWeight: '500' },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  switchLabel: { fontSize: 14, fontWeight: '500', flex: 1 },
  submitBtn: { backgroundColor: '#FFCC00', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  submitBtnText: { color: '#000', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  optionText: { fontSize: 16, fontWeight: '500' }
});
