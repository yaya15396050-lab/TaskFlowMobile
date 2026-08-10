import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Switch, Modal, Alert, ActivityIndicator, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

const DEPARTMENTS = ['RH', 'FINANCE', 'AUDIT & COMPTABILITÉ', 'JURIDIQUE', 'CONSEIL'];
const CATEGORIES = ['Audit Fiscal', 'Déclaration Sociale', 'Constitution Société', 'Conseil Juridique', 'Gestion Paie'];

export default function CreateDiligenceScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    code: 'DLG#' + Math.floor(100 + Math.random() * 900),
    name: '',
    startDate: new Date(),
    deadline: new Date(),
    withoutDeadline: false,
    department: '',
    category: '',
    client_id: '',
    send_email: true,
    send_sms: false,
    send_whatsapp: false
  });

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [modalType, setModalType] = useState<null | 'department' | 'category' | 'client'>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await api.get('/clients');
        setClients(response.data.data || response.data || []);
      } catch (error) {
        console.error('Erreur chargement clients:', error);
        Alert.alert('Erreur', 'Impossible de charger la liste des clients.');
      } finally {
        setLoading(false);
      }
    };
    fetchClients();
  }, []);

  const handleSubmit = async () => {
    if (!form.name || !form.department || (!form.deadline && !form.withoutDeadline)) {
      Alert.alert('Erreur', 'Veuillez remplir les champs obligatoires (*)');
      return;
    }

    setSubmitting(true);
    try {
      const selectedClient = clients.find(c => String(c.id) === form.client_id);
      const reqText = `Diligence pour ${selectedClient ? selectedClient.name : 'Client inconnu'}.
Département : ${form.department}.
Catégorie : ${form.category || 'Général'}.
Date de début : ${form.startDate.toLocaleDateString('fr-FR')}.
Date limite : ${form.withoutDeadline ? 'Aucune' : form.deadline.toLocaleDateString('fr-FR')}.
Code : ${form.code}
Notification Email : ${form.send_email ? 'Oui' : 'Non'}
Notification SMS : ${form.send_sms ? 'Oui' : 'Non'}
Notification WhatsApp : ${form.send_whatsapp ? 'Oui' : 'Non'}`;

      await api.post('/customer-requests/storeRequest', {
        name: form.name,
        type_request: 'diligence',
        request_text: reqText,
        send_email: form.send_email ? 1 : 0,
        send_sms: form.send_sms ? 1 : 0,
        send_whatsapp: form.send_whatsapp ? 1 : 0
      });

      Alert.alert('Succès', 'Diligence enregistrée sous forme de demande avec succès !', [
        { text: 'OK', onPress: () => router.push('/(tabs)/diligences') }
      ]);
    } catch (error: any) {
      console.error('Erreur création diligence:', error.response?.data || error.message);
      Alert.alert('Erreur', 'Impossible de soumettre la demande de diligence.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderModalContent = () => {
    if (modalType === 'department') {
      return DEPARTMENTS.map((opt, i) => (
        <TouchableOpacity 
          key={i} 
          style={styles.optionItem} 
          onPress={() => { setForm({ ...form, department: opt }); setModalType(null); }}
        >
          <Text style={[styles.optionText, { color: themeColors.text }]}>{opt}</Text>
          {form.department === opt && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
        </TouchableOpacity>
      ));
    }
    if (modalType === 'category') {
      return CATEGORIES.map((opt, i) => (
        <TouchableOpacity 
          key={i} 
          style={styles.optionItem} 
          onPress={() => { setForm({ ...form, category: opt }); setModalType(null); }}
        >
          <Text style={[styles.optionText, { color: themeColors.text }]}>{opt}</Text>
          {form.category === opt && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
        </TouchableOpacity>
      ));
    }
    if (modalType === 'client') {
      const filteredClients = clients.filter(c => (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()));
      return (
        <View style={{ flex: 1 }}>
          <TextInput
            style={{
              height: 45,
              borderWidth: 1,
              borderColor: themeColors.border,
              borderRadius: 10,
              paddingHorizontal: 15,
              marginBottom: 15,
              color: themeColors.text,
              backgroundColor: themeColors.background,
            }}
            placeholder="Rechercher un client..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <FlatList
            data={filteredClients}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={styles.optionItem} 
                onPress={() => { setForm({ ...form, client_id: String(item.id) }); setModalType(null); }}
              >
                <Text style={[styles.optionText, { color: themeColors.text }]}>{item.name}</Text>
                {form.client_id === String(item.id) && <Ionicons name="checkmark" size={20} color="#FFCC00" />}
              </TouchableOpacity>
            )}
          />
        </View>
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

  const selectedClient = clients.find(c => String(c.id) === form.client_id);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ajouter une diligence</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Détails de la diligence</Text>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Département <Text style={styles.required}>*</Text></Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => setModalType('department')}
          >
            <Text style={[styles.selectText, { color: form.department ? themeColors.text : '#666' }]}>
              {form.department || 'Sélectionner un département'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>#Code</Text>
          <TextInput 
            style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.textSecondary, opacity: 0.7 }]}
            value={form.code}
            editable={false}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>
            Nom de la diligence *
          </Text>
          <TextInput 
            style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
            placeholder="Ex: Audit Fiscal 2023"
            placeholderTextColor="#666"
            value={form.name}
            onChangeText={(t) => setForm({...form, name: t})}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Date de début *
            </Text>
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => setShowStartPicker(true)}
            >
              <Text style={[styles.selectText, { color: themeColors.text }]}>
                {form.startDate.toLocaleDateString('fr-FR')}
              </Text>
              <Ionicons name="calendar-outline" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Date limite {!form.withoutDeadline && <Text style={styles.required}>*</Text>}
            </Text>
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, opacity: form.withoutDeadline ? 0.5 : 1 }]}
              onPress={() => !form.withoutDeadline && setShowEndPicker(true)}
              disabled={form.withoutDeadline}
            >
              <Text style={[styles.selectText, { color: form.withoutDeadline ? '#888' : themeColors.text }]}>
                {form.withoutDeadline ? 'N/A' : form.deadline.toLocaleDateString('fr-FR')}
              </Text>
              <Ionicons name="calendar-outline" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={form.startDate}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowStartPicker(false);
              if (date) setForm(prev => ({ ...prev, startDate: date }));
            }}
          />
        )}

        {showEndPicker && (
          <DateTimePicker
            value={form.deadline}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowEndPicker(false);
              if (date) setForm(prev => ({ ...prev, deadline: date }));
            }}
          />
        )}

        <View style={styles.switchRow}>
          <Switch 
            value={form.withoutDeadline}
            onValueChange={(v) => setForm({...form, withoutDeadline: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.withoutDeadline ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary }]}>
            Il n'y a pas de date limite
          </Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Catégorie de diligence</Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => setModalType('category')}
          >
            <Text style={[styles.selectText, { color: form.category ? themeColors.text : '#666' }]}>
              {form.category || 'Sélectionner une catégorie'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Client</Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => { setSearchQuery(''); setModalType('client'); }}
          >
            <Text style={[styles.selectText, { color: form.client_id ? themeColors.text : '#666' }]}>
              {selectedClient ? selectedClient.name : 'Sélectionner un client'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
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
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par E-mail (actif)</Text>
        </View>

        <View style={styles.switchRow}>
          <Switch 
            value={form.send_sms}
            onValueChange={(v) => setForm({...form, send_sms: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.send_sms ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par SMS (non configuré)</Text>
        </View>

        <View style={styles.switchRow}>
          <Switch 
            value={form.send_whatsapp}
            onValueChange={(v) => setForm({...form, send_whatsapp: v})}
            trackColor={{ false: '#767577', true: 'rgba(255, 204, 0, 0.5)' }}
            thumbColor={form.send_whatsapp ? '#FFCC00' : '#f4f3f4'}
          />
          <Text style={[styles.switchLabel, { color: themeColors.textSecondary, marginLeft: 10 }]}>Notifier par WhatsApp (non configuré)</Text>
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, { opacity: submitting ? 0.7 : 1 }]} 
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? <ActivityIndicator color="#000" /> : <Text style={styles.submitBtnText}>Enregistrer la diligence</Text>}
        </TouchableOpacity>

      </ScrollView>

      {/* Modal Universelle */}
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
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  switchLabel: { fontSize: 14, fontWeight: '500', flex: 1 },
  submitBtn: { backgroundColor: '#FFCC00', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 20, elevation: 3 },
  submitBtnText: { color: '#000', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  optionText: { fontSize: 16, fontWeight: '500' }
});
