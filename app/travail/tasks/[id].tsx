import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchTaskDetails = async () => {
    try {
      const response = await api.get(`/tasks/${id}`);
      setTask(response.data);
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
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFCC00" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Détails de la Tâche</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 55, paddingHorizontal: 20, paddingBottom: 25, borderBottomLeftRadius: 35, borderBottomRightRadius: 35, elevation: 5, zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 5, marginLeft: -5 },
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
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 15 },
  infoTextWrapper: { flex: 1 },
  infoLabel: { color: '#888', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  infoValue: { fontSize: 15, fontWeight: '600' },
  descriptionText: { fontSize: 15, lineHeight: 22, fontWeight: '500' }
});
