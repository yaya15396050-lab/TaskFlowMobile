import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Image, Linking, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';

export default function EmployeeDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const response = await api.get(`/employees/${id}`);
        setEmployee(response.data);
      } catch (error) {
        console.error('Erreur chargement employé:', error);
        Alert.alert('Erreur', 'Impossible de charger les données de l\'employé.');
      } finally {
        setLoading(false);
      }
    };
    fetchEmployee();
  }, [id]);

  const handleCall = () => employee?.mobile && Linking.openURL(`tel:${employee.mobile}`);
  const handleWhatsApp = () => employee?.mobile && Linking.openURL(`whatsapp://send?phone=${employee.mobile}`);
  const handleEmail = () => employee?.email && Linking.openURL(`mailto:${employee.email}`);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  if (!employee) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Ionicons name="alert-circle-outline" size={60} color={themeColors.textSecondary} />
        <Text style={{ color: themeColors.textSecondary, marginTop: 12, fontSize: 16 }}>Employé introuvable</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20, padding: 15, backgroundColor: '#FFCC00', borderRadius: 15 }}>
          <Text style={{ fontWeight: '800' }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const avatarUri = employee.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(employee.name)}&background=random&size=200`;

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <Image
            source={{ uri: avatarUri }}
            style={styles.headerBg}
            blurRadius={10}
          />
          <View style={styles.headerOverlay}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>

            <View style={styles.avatarWrapper}>
              <Image source={{ uri: avatarUri }} style={styles.mainAvatar} />
              <View style={[styles.statusOnline, { backgroundColor: employee.status === 'active' ? '#2ecc71' : '#95a5a6' }]} />
            </View>

            <Text style={styles.nameText}>{employee.name}</Text>
            <Text style={styles.roleText}>{employee.role || 'Employé'} • {employee.dept || 'N/A'}</Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: themeColors.text }]}>{employee.projects_count ?? '—'}</Text>
            <Text style={styles.statLabel}>Projets</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: themeColors.text }]}>{employee.tasks_count ?? '—'}</Text>
            <Text style={styles.statLabel}>Tâches</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: themeColors.text }]}>{employee.status === 'active' ? 'Actif' : 'Inactif'}</Text>
            <Text style={styles.statLabel}>Statut</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FFCC00' }]} onPress={handleCall}>
            <Ionicons name="call" size={22} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#2ecc71' }]} onPress={handleWhatsApp}>
            <Ionicons name="logo-whatsapp" size={22} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3498db' }]} onPress={handleEmail}>
            <Ionicons name="mail" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Info Sections */}
        <View style={styles.infoWrapper}>
          <View style={[styles.infoCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
            <Text style={styles.sectionTitle}>Informations de contact</Text>

            {employee.email && (
              <View style={styles.infoItem}>
                <Ionicons name="mail-outline" size={20} color="#FFCC00" />
                <View style={styles.infoTextWrapper}>
                  <Text style={styles.infoLabel}>Email Professionnel</Text>
                  <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.email}</Text>
                </View>
              </View>
            )}

            {employee.mobile && (
              <View style={styles.infoItem}>
                <Ionicons name="phone-portrait-outline" size={20} color="#FFCC00" />
                <View style={styles.infoTextWrapper}>
                  <Text style={styles.infoLabel}>Téléphone</Text>
                  <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.mobile}</Text>
                </View>
              </View>
            )}

            {employee.address && (
              <View style={styles.infoItem}>
                <Ionicons name="location-outline" size={20} color="#FFCC00" />
                <View style={styles.infoTextWrapper}>
                  <Text style={styles.infoLabel}>Adresse</Text>
                  <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.address}</Text>
                </View>
              </View>
            )}
          </View>

          <View style={[styles.infoCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border, marginTop: 20 }]}>
            <Text style={styles.sectionTitle}>Détails Professionnels</Text>

            <View style={styles.infoItem}>
              <Ionicons name="card-outline" size={20} color="#FFCC00" />
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>Matricule</Text>
                <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.employee_id || 'N/A'}</Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="briefcase-outline" size={20} color="#FFCC00" />
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>Date d'intégration</Text>
                <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.joining_date || 'N/A'}</Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="business-outline" size={20} color="#FFCC00" />
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>Département</Text>
                <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.dept || 'N/A'}</Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="people-outline" size={20} color="#FFCC00" />
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>Responsable hiérarchique</Text>
                <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.reporting_to || 'N/A'}</Text>
              </View>
            </View>

            {employee.date_of_birth && employee.date_of_birth !== 'N/A' && (
              <View style={styles.infoItem}>
                <Ionicons name="calendar-outline" size={20} color="#FFCC00" />
                <View style={styles.infoTextWrapper}>
                  <Text style={styles.infoLabel}>Date de naissance</Text>
                  <Text style={[styles.infoValue, { color: themeColors.text }]}>{employee.date_of_birth}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        <View style={{ height: 50 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: { height: 280, position: 'relative' },
  headerBg: { position: 'absolute', width: '100%', height: '100%' },
  headerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 50,
  },
  backBtn: {
    position: 'absolute',
    top: 55,
    left: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
    padding: 8,
  },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  mainAvatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: '#FFCC00' },
  statusOnline: { position: 'absolute', bottom: 4, right: 4, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#FFF' },
  nameText: { color: '#FFF', fontSize: 20, fontWeight: '900', marginBottom: 4 },
  roleText: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#181818',
    marginHorizontal: 20,
    marginTop: -25,
    borderRadius: 20,
    paddingVertical: 18,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '900' },
  statLabel: { color: '#888', fontSize: 11, fontWeight: '600', marginTop: 3 },
  statDivider: { width: 1, marginVertical: 5 },
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 25, marginBottom: 10 },
  actionBtn: { width: 55, height: 55, borderRadius: 18, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  infoWrapper: { paddingHorizontal: 20, marginTop: 20 },
  infoCard: { borderRadius: 20, borderWidth: 1, padding: 20 },
  sectionTitle: { color: '#FFCC00', fontSize: 14, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 20 },
  infoItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 18, gap: 15 },
  infoTextWrapper: { flex: 1 },
  infoLabel: { color: '#888', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  infoValue: { fontSize: 15, fontWeight: '600' },
});
