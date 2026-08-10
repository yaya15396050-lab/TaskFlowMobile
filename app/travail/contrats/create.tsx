import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import api from '@/services/api-service';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function CreateContractScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [clients, setClients] = useState<any[]>([]);
  const [contractTypes, setContractTypes] = useState<any[]>([]);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'client' | 'type'>('client');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({
    contractNumber: '',
    client_id: '',
    subject: '',
    amount: '',
    contract_type_id: '',
    startDate: new Date(),
    endDate: new Date(),
    description: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const clientsRes = await api.get('/clients');
        // clientsRes.data peut être un tableau ou un objet { data: [...] }
        setClients(clientsRes.data.data || clientsRes.data);

        const typesRes = await api.get('/contract-types');
        setContractTypes(typesRes.data.data || typesRes.data);
      } catch (error) {
        console.error('Erreur chargement donnees contrat:', error);
      }
    };
    loadData();
  }, []);

  const openModal = (type: 'client' | 'type') => {
    setModalType(type);
    setModalVisible(true);
  };

  const selectItem = (id: string) => {
    if (modalType === 'client') {
      setForm({...form, client_id: id});
    } else {
      setForm({...form, contract_type_id: id});
    }
    setModalVisible(false);
  };

  const handleSave = async () => {
    if (!form.client_id || !form.subject || !form.contract_type_id) {
      Alert.alert('Erreur', 'Veuillez remplir les champs obligatoires.');
      return;
    }
    try {
      await api.post('/contracts', {
        ...form,
        start_date: form.startDate.toISOString().split('T')[0],
        end_date: form.endDate.toISOString().split('T')[0],
      });
      Alert.alert('Succès', 'Contrat enregistré.');
      router.back();
    } catch (error) {
      console.error('Erreur enregistrement:', error);
      Alert.alert('Erreur', 'Impossible d\'enregistrer le contrat.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ajouter un contrat</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Détails du contrat</Text>

        {/* Client */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Client *</Text>
          <TouchableOpacity 
            style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
            onPress={() => openModal('client')}
          >
            <Text style={[styles.selectText, { color: form.client_id ? themeColors.text : '#aaa' }]}>
              {clients.find(c => String(c.id) === String(form.client_id))?.name || 'Sélectionner un client'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Subject */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Objet du contrat *</Text>
          <TextInput
            style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
            placeholder="Ex: Audit Fiscal Annuel"
            placeholderTextColor="#aaa"
            value={form.subject}
            onChangeText={(t) => setForm({...form, subject: t})}
          />
        </View>

        {/* Type + Amount */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Type de contrat</Text>
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => openModal('type')}
            >
              <Text style={[styles.selectText, { color: form.contract_type_id ? themeColors.text : '#aaa' }]}>
                {contractTypes.find(t => String(t.id) === String(form.contract_type_id))?.name || 'Sélectionner'}
              </Text>
              <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Valeur</Text>
            <View style={[styles.amountBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}>
              <TextInput
                style={[styles.amountInput, { color: themeColors.text }]}
                placeholder="0"
                placeholderTextColor="#aaa"
                keyboardType="numeric"
                value={form.amount}
                onChangeText={(t) => setForm({...form, amount: t})}
              />
              <Text style={[styles.currency, { color: themeColors.textSecondary }]}>XOF</Text>
            </View>
          </View>
        </View>

        {/* Dates */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Date de début *</Text>
            <TouchableOpacity style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]} onPress={() => setShowStartPicker(true)}>
              <Text style={[styles.selectText, { color: themeColors.text }]}>{form.startDate.toLocaleDateString()}</Text>
              <Ionicons name="calendar-outline" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Date de fin</Text>
            <TouchableOpacity style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]} onPress={() => setShowEndPicker(true)}>
              <Text style={[styles.selectText, { color: themeColors.text }]}>{form.endDate.toLocaleDateString()}</Text>
              <Ionicons name="calendar-outline" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={form.startDate}
            mode="date"
            display="default"
            onValueChange={(event: any, date?: Date) => {
              setShowStartPicker(false);
              if (date) setForm({...form, startDate: date});
            }}
            onDismiss={() => setShowStartPicker(false)}
            onNeutralButtonPress={() => setShowStartPicker(false)}
          />
        )}

        {showEndPicker && (
          <DateTimePicker
            value={form.endDate}
            mode="date"
            display="default"
            onValueChange={(event: any, date?: Date) => {
              setShowEndPicker(false);
              if (date) setForm({...form, endDate: date});
            }}
            onDismiss={() => setShowEndPicker(false)}
            onNeutralButtonPress={() => setShowEndPicker(false)}
          />
        )}

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>Description</Text>
          <TextInput
            style={[styles.inputArea, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
            placeholder="Détails..."
            placeholderTextColor="#aaa"
            multiline
            numberOfLines={4}
            value={form.description}
            onChangeText={(t) => setForm({...form, description: t})}
          />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
          <Text style={styles.submitBtnText}>Enregistrer le contrat</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Selection avec Recherche */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <Text style={styles.modalTitle}>{modalType === 'client' ? 'Sélectionner un client' : 'Sélectionner un type'}</Text>
            
            {modalType === 'client' && (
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
                onChangeText={(text) => {
                  setSearchQuery(text);
                }}
              />
            )}

            <FlatList
              data={
                modalType === 'client'
                  ? clients.filter(c => (c.name || '').toLowerCase().includes((searchQuery || '').toLowerCase()))
                  : contractTypes
              }
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => selectItem(item.id)}>
                  <Text style={{ color: themeColors.text }}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Text style={{ color: themeColors.accent }}>Fermer</Text>
            </TouchableOpacity>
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
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  required: { color: '#e74c3c' },
  input: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15, fontWeight: '500' },
  selectBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  codeBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  codePrefix: { fontSize: 13, fontWeight: '800', marginRight: 4 },
  codeInput: { flex: 1, fontSize: 16, fontWeight: '700' },
  amountBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center' },
  amountInput: { flex: 1, fontSize: 16, fontWeight: '700' },
  currency: { fontSize: 14, fontWeight: '700', marginLeft: 8 },
  inputArea: { height: 120, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, paddingTop: 15, fontSize: 15, fontWeight: '500', textAlignVertical: 'top' },
  submitBtn: { backgroundColor: '#3498db', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  modalContainer: { flex: 1, justifyContent: 'center', padding: 20 },
  modalContent: { borderRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 15 },
  modalItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  closeBtn: { marginTop: 15, alignItems: 'center' },
});
