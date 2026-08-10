import { StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect, useCallback } from 'react';
import api from '@/services/api-service';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const GENDERS = [
  { value: 'male', label: 'Masculin' },
  { value: 'female', label: 'Féminin' },
  { value: 'others', label: 'Autre' }
];

const MARITAL_STATUSES = [
  { value: 'single', label: 'Célibataire' },
  { value: 'married', label: 'Marié(e)' },
  { value: 'divorced', label: 'Divorcé(e)' },
  { value: 'widow', label: 'Veuf/Veuve' }
];

// Composants extraits HORS du composant principal
type FormSectionProps = { title: string; children: React.ReactNode; themeColors: any };
const FormSection = ({ title, children, themeColors }: FormSectionProps) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { color: themeColors.text }]}>{title}</Text>
    <View style={styles.sectionDivider} />
    {children}
  </View>
);

type InputLabelProps = { label: string; required?: boolean; themeColors: any };
const InputLabel = ({ label, required = false, themeColors }: InputLabelProps) => (
  <Text style={[styles.label, { color: themeColors.textSecondary }]}>
    {label} {required && <Text style={styles.required}>*</Text>}
  </Text>
);

export default function CreateEmployeeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  // Options dynamiques chargées depuis le backend
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Formulaire d'envoi
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    employee_id: '',
    address: '',
    mobile: '',
    joining_date: new Date(),
    gender: 'male',
    designation_id: '',
    department_id: '',
    marital_status: 'single',
    date_of_birth: new Date(1990, 0, 1),
    parent_id: '' // Responsable
  });

  // Pickers
  const [showJoinPicker, setShowJoinPicker] = useState(false);
  const [showDobPicker, setShowDobPicker] = useState(false);

  // Modal de sélection
  const [modalVisible, setModalVisible] = useState(false);
  const [activeSelect, setActiveSelect] = useState<null | { key: keyof typeof form, title: string, options: { value: string, label: string }[] }>(null);

  useEffect(() => {
    const fetchFormData = async () => {
      try {
        const response = await api.get('/employee-form-data');
        setDepartments(response.data.departments || []);
        setDesignations(response.data.designations || []);
        setEmployees(response.data.employees || []);
        
        if (response.data.last_employee_id) {
          setForm(prev => ({ ...prev, employee_id: `EMP-${response.data.last_employee_id}` }));
        }
      } catch (error) {
        console.error('Erreur chargement employee-form-data:', error);
        Alert.alert('Erreur', 'Impossible de charger les options de formulaire.');
      } finally {
        setLoadingOptions(false);
      }
    };
    fetchFormData();
  }, []);

  const openSelect = useCallback((key: keyof typeof form, title: string, options: { value: string, label: string }[]) => {
    setActiveSelect({ key, title, options });
    setModalVisible(true);
  }, []);

  const handleSave = async () => {
    if (!form.name || !form.email || !form.password || !form.employee_id) {
      Alert.alert('Champs obligatoires', 'Veuillez remplir les champs obligatoires (*).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        joining_date: form.joining_date.toISOString().split('T')[0],
        date_of_birth: form.date_of_birth.toISOString().split('T')[0],
        designation_id: form.designation_id ? Number(form.designation_id) : null,
        department_id: form.department_id ? Number(form.department_id) : null,
        parent_id: form.parent_id ? Number(form.parent_id) : null
      };

      await api.post('/employees', payload);
      Alert.alert('Succès', 'L\'employé a été créé avec succès.');
      router.push('/rh/employes');
    } catch (error: any) {
      console.error('Erreur creation employe:', error.response?.data || error.message);
      Alert.alert('Erreur', error.response?.data?.error || 'Impossible d\'enregistrer l\'employé. Vérifiez l\'email ou le matricule unique.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <ProtectedRoute permission="add_employees" redirectTo="/(tabs)">
      <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#181818' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nouveau Collaborateur</Text>
          <TouchableOpacity onPress={handleSave} disabled={submitting}>
             {submitting ? <ActivityIndicator size="small" color="#FFCC00" /> : <Ionicons name="checkmark-circle" size={28} color="#FFCC00" />}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        {/* Identifiants */}
        <FormSection title="Identifiants d'accès" themeColors={themeColors}>
          <View style={styles.inputGroup}>
            <InputLabel label="Nom Complet" required themeColors={themeColors} />
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="Ex: Keyman Constant"
              placeholderTextColor="#888"
              value={form.name}
              onChangeText={(t) => setForm(prev => ({ ...prev, name: t }))}
            />
          </View>

          <View style={styles.inputGroup}>
            <InputLabel label="Adresse E-mail" required themeColors={themeColors} />
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="email@example.com"
              placeholderTextColor="#888"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(t) => setForm(prev => ({ ...prev, email: t }))}
            />
          </View>

          <View style={styles.inputGroup}>
            <InputLabel label="Mot de passe" required themeColors={themeColors} />
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
              placeholder="Au moins 8 caractères"
              placeholderTextColor="#888"
              secureTextEntry
              value={form.password}
              onChangeText={(t) => setForm(prev => ({ ...prev, password: t }))}
            />
          </View>
        </FormSection>

        {/* Détails RH */}
        <FormSection title="Détails Administratifs" themeColors={themeColors}>
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <InputLabel label="Matricule" required themeColors={themeColors} />
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
                placeholder="EMP-01"
                placeholderTextColor="#888"
                value={form.employee_id}
                onChangeText={(t) => setForm(prev => ({ ...prev, employee_id: t }))}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <InputLabel label="Téléphone Mobile" themeColors={themeColors} />
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground, color: themeColors.text }]}
                placeholder="0700000000"
                placeholderTextColor="#888"
                keyboardType="phone-pad"
                value={form.mobile}
                onChangeText={(t) => setForm(prev => ({ ...prev, mobile: t }))}
              />
            </View>
          </View>

          {/* Date d'embauche */}
          <View style={styles.inputGroup}>
            <InputLabel label="Date d'intégration *" themeColors={themeColors} />
            <TouchableOpacity 
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => setShowJoinPicker(true)}
            >
              <Text style={[styles.selectText, { color: themeColors.text }]}>
                {form.joining_date.toLocaleDateString('fr-FR')}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          {showJoinPicker && (
            <DateTimePicker
              value={form.joining_date}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowJoinPicker(false);
                if (date) setForm(prev => ({ ...prev, joining_date: date }));
              }}
            />
          )}

          {/* Genre et Situation */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <InputLabel label="Sexe" themeColors={themeColors} />
              <TouchableOpacity
                style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                onPress={() => openSelect('gender', 'Genre', GENDERS)}
              >
                <Text style={{ color: themeColors.text }}>
                  {GENDERS.find(g => g.value === form.gender)?.label || 'Sélectionner'}
                </Text>
                <Ionicons name="chevron-down" size={18} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <InputLabel label="État civil" themeColors={themeColors} />
              <TouchableOpacity
                style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
                onPress={() => openSelect('marital_status', 'Situation familiale', MARITAL_STATUSES)}
              >
                <Text style={{ color: themeColors.text }}>
                  {MARITAL_STATUSES.find(m => m.value === form.marital_status)?.label || 'Sélectionner'}
                </Text>
                <Ionicons name="chevron-down" size={18} color={themeColors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Département, Poste, Responsable */}
          <View style={styles.inputGroup}>
            <InputLabel label="Département" themeColors={themeColors} />
            <TouchableOpacity
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => openSelect('department_id', 'Département', departments.map(d => ({ value: String(d.id), label: d.name })))}
            >
              <Text style={{ color: form.department_id ? themeColors.text : '#888' }}>
                {departments.find(d => String(d.id) === form.department_id)?.name || 'Sélectionner un département'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <InputLabel label="Poste / Fonction" themeColors={themeColors} />
            <TouchableOpacity
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => openSelect('designation_id', 'Poste / Fonction', designations.map(d => ({ value: String(d.id), label: d.name })))}
            >
              <Text style={{ color: form.designation_id ? themeColors.text : '#888' }}>
                {designations.find(d => String(d.id) === form.designation_id)?.name || 'Sélectionner un poste'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <InputLabel label="Responsable Hiérarchique" themeColors={themeColors} />
            <TouchableOpacity
              style={[styles.selectBox, { borderColor: themeColors.border, backgroundColor: themeColors.cardBackground }]}
              onPress={() => openSelect('parent_id', 'Responsable', employees.map(e => ({ value: String(e.id), label: e.name })))}
            >
              <Text style={{ color: form.parent_id ? themeColors.text : '#888' }}>
                {employees.find(e => String(e.id) === form.parent_id)?.name || 'Sélectionner un responsable'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={themeColors.textSecondary} />
            </TouchableOpacity>
          </View>
        </FormSection>

        {/* Bouton de sauvegarde */}
        <TouchableOpacity 
          style={[styles.submitBtn, { backgroundColor: '#FFCC00', opacity: submitting ? 0.7 : 1 }]}
          onPress={handleSave}
          disabled={submitting}
        >
          {submitting ? <ActivityIndicator color="#000" /> : <Text style={styles.submitBtnText}>AJOUTER LE COLLABORATEUR</Text>}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal Selection */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>{activeSelect?.title}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={activeSelect?.options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.optionItem, { borderBottomColor: themeColors.border }]}
                  onPress={() => {
                    if (activeSelect) setForm(prev => ({ ...prev, [activeSelect.key]: item.value }));
                    setModalVisible(false);
                  }}
                >
                  <Text style={[styles.optionLabel, { color: themeColors.text }]}>{item.label}</Text>
                  {activeSelect && form[activeSelect.key] === item.value && (
                    <Ionicons name="checkmark-circle" size={22} color="#FFCC00" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 55, paddingHorizontal: 25, paddingBottom: 25, borderBottomLeftRadius: 35, borderBottomRightRadius: 35, elevation: 8, zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 5, marginLeft: -5 },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  content: { padding: 20, paddingBottom: 50 },
  section: { marginBottom: 30 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionDivider: { height: 2, backgroundColor: '#FFCC00', width: 45, marginBottom: 20 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  required: { color: '#e74c3c' },
  input: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15, fontWeight: '500' },
  selectBox: { height: 55, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center' },
  submitBtn: { height: 60, borderRadius: 15, justifyContent: 'center', alignItems: 'center', elevation: 4, marginTop: 10 },
  submitBtnText: { fontSize: 15, fontWeight: '800', color: '#000', letterSpacing: 0.5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1 },
  optionLabel: { fontSize: 15, fontWeight: '600' }
});
