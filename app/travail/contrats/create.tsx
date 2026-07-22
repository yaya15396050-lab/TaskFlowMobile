import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';

export default function CreateContractScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [form, setForm] = useState({
    contractNumber: '',
    client_id: '',
    client_name: '',
    subject: '',
    amount: '',
    contract_type_id: '',
    contract_type_name: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  const [clients, setClients] = useState<any[]>([]);
  const [contractTypes, setContractTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeSelect, setActiveSelect] = useState<null | { key: 'client' | 'contractType'; title: string; options: any[] }>(null);
  const [searchText, setSearchText] = useState('');

  // Charger les clients et les types de contrat
  useEffect(() => {
    const loadFormData = async () => {
      setLoading(true);
      try {
        const [clientsRes, typesRes] = await Promise.all([
          api.get('/clients'),
          api.get('/contract-types')
        ]);
        setClients(clientsRes.data || []);
        setContractTypes(typesRes.data || []);
      } catch (error) {
        console.error('Erreur chargement formulaire contrat:', error);
        Alert.alert('Erreur', 'Impossible de charger les clients ou les types de contrat.');
      } finally {
        setLoading(false);
      }
    };
    loadFormData();
  }, []);

  const openSelect = (key: 'client' | 'contractType', title: string, options: any[]) => {
    setSearchText('');
    setActiveSelect({ key, title, options });
    setModalVisible(true);
  };

  const handleSelect = (item: any) => {
    if (!activeSelect) return;

    if (activeSelect.key === 'client') {
      setForm({
        ...form,
        client_id: item.id,
        client_name: item.company_name || item.name
      });
    } else if (activeSelect.key === 'contractType') {
      setForm({
        ...form,
        contract_type_id: item.id,
        contract_type_name: item.name
      });
    }
    setModalVisible(false);
  };

  const handleSubmit = async () => {
    if (!form.client_id || !form.subject || !form.amount || !form.contract_type_id) {
      Alert.alert('Champs obligatoires', 'Veuillez remplir le client, l\'objet, la valeur et le type de contrat.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/contracts', {
        client_id: form.client_id,
        subject: form.subject,
        amount: form.amount,
        contract_type_id: form.contract_type_id,
        contract_number: form.contractNumber || undefined,
        start_date: form.startDate || undefined,
        end_date: form.endDate || undefined,
        description: form.description || undefined,
      });

      Alert.alert('Succès', 'Le contrat a été enregistré avec succès.', [
        { text: 'OK', onPress: () => router.replace('/travail/contrats') }
      ]);
    } catch (error: any) {
      console.error('Erreur création contrat:', error.response?.data || error.message);
      Alert.alert('Erreur', error.response?.data?.error || 'Impossible d\'enregistrer le contrat. Vérifiez les données saisies.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtrer les options de recherche dans le modal
  const filteredOptions = activeSelect?.options.filter(option => {
    const term = searchText.toLowerCase();
    if (activeSelect.key === 'client') {
      return (option.name || '').toLowerCase().includes(term) || (option.company_name || '').toLowerCase().includes(term);
    }
    return (option.name || '').toLowerCase().includes(term);
  }) || [];

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ajouter un contrat</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator size="small" color="#FFCC00" />
            ) : (
              <Ionicons name="checkmark-circle" size={28} color="#FFCC00" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#FFCC00" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Détails du contrat</Text>

          {/* Contract Number + Client */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 0.35, marginRight: 10 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>
                N° Contrat
              </Text>
              <View style={[styles.codeBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}>
                <Text style={[styles.codePrefix, { color: themeColors.textSecondary }]}>CONT#</Text>
                <TextInput
                  style={[styles.codeInput, { color: themeColors.text }]}
                  value={form.contractNumber}
                  placeholder="Auto"
                  placeholderTextColor="#888"
                  onChangeText={(t) => setForm({...form, contractNumber: t})}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 0.65 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>
                Client <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity 
                style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                onPress={() => openSelect('client', 'Sélectionner un Client', clients)}
              >
                <Text style={[styles.selectText, { color: form.client_id ? themeColors.text : '#aaa' }]} numberOfLines={1}>
                  {form.client_name || 'Sélectionner'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Subject */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Objet du contrat <Text style={styles.required}>*</Text>
            </Text>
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
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Type de contrat <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity 
                style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                onPress={() => openSelect('contractType', 'Type de contrat', contractTypes)}
              >
                <Text style={[styles.selectText, { color: form.contract_type_id ? themeColors.text : '#aaa' }]} numberOfLines={1}>
                  {form.contract_type_name || 'Sélectionner'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Valeur <Text style={styles.required}>*</Text></Text>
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
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>
                Date de début (AAAA-MM-JJ)
              </Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
                placeholder="AAAA-MM-JJ"
                placeholderTextColor="#aaa"
                value={form.startDate}
                onChangeText={(t) => setForm({...form, startDate: t})}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>
                Date de fin (AAAA-MM-JJ)
              </Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
                placeholder="AAAA-MM-JJ"
                placeholderTextColor="#aaa"
                value={form.endDate}
                onChangeText={(t) => setForm({...form, endDate: t})}
              />
            </View>
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Description / Notes</Text>
            <TextInput
              style={[styles.inputArea, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="Détails supplémentaires du contrat..."
              placeholderTextColor="#aaa"
              multiline
              numberOfLines={4}
              value={form.description}
              onChangeText={(t) => setForm({...form, description: t})}
            />
          </View>

          <TouchableOpacity 
            style={[styles.submitBtn, { opacity: submitting ? 0.7 : 1 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitBtnText}>Enregistrer le contrat</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Select Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>{activeSelect?.title}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>

            {/* Barre de recherche */}
            <View style={[styles.searchBarContainer, { borderColor: themeColors.border }]}>
              <Ionicons name="search" size={20} color="#888" style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.searchBarInput, { color: themeColors.text }]}
                placeholder="Rechercher..."
                placeholderTextColor="#888"
                value={searchText}
                onChangeText={setSearchText}
              />
            </View>

            <FlatList 
              data={filteredOptions}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40 }}
              renderItem={({ item }) => {
                const label = activeSelect?.key === 'client' ? (item.company_name || item.name) : item.name;
                const isSelected = activeSelect?.key === 'client' ? (form.client_id === item.id) : (form.contract_type_id === item.id);
                return (
                  <TouchableOpacity 
                    style={[styles.optionItem, { borderBottomColor: themeColors.border }]}
                    onPress={() => handleSelect(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionLabel, { color: themeColors.text }]}>{label}</Text>
                      {activeSelect?.key === 'client' && item.email && (
                        <Text style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{item.email}</Text>
                      )}
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color="#FFCC00" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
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
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  codeInput: { flex: 1, fontSize: 15, fontWeight: '700' },
  amountBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center' },
  amountInput: { flex: 1, fontSize: 15, fontWeight: '700' },
  currency: { fontSize: 14, fontWeight: '700', marginLeft: 8 },
  inputArea: { height: 120, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, paddingTop: 15, fontSize: 15, fontWeight: '500', textAlignVertical: 'top' },
  submitBtn: { backgroundColor: '#3498db', height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 35, borderTopRightRadius: 35, padding: 30, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  searchBarContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 45, marginBottom: 15 },
  searchBarInput: { flex: 1, fontSize: 14 },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1 },
  optionLabel: { fontSize: 15, fontWeight: '600' }
});
