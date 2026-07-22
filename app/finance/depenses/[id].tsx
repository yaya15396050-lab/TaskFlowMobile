import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];

  const expense = {
    id,
    title: 'Frais de déplacement',
    category: 'Transport',
    date: '12/10/2024',
    amount: '45 000',
    currency: 'FCFA',
    status: 'Approuvé',
    description: 'Taxi, repas et péage pour mission client'
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}> 
      <View style={[styles.header, { backgroundColor: '#181818' }]}> 
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFCC00" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Détail dépense</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}> 
          <Text style={[styles.title, { color: themeColors.text }]}>{expense.title}</Text>
          <Text style={[styles.meta, { color: themeColors.textSecondary }]}>{expense.category} • {expense.date}</Text>
          <View style={styles.detailsRow}>
            <Text style={[styles.detailLabel, { color: themeColors.textSecondary }]}>Montant</Text>
            <Text style={[styles.detailValue, { color: themeColors.text }]}>{expense.amount} {expense.currency}</Text>
          </View>
          <View style={styles.detailsRow}>
            <Text style={[styles.detailLabel, { color: themeColors.textSecondary }]}>Statut</Text>
            <Text style={[styles.detailValue, { color: themeColors.text }]}>{expense.status}</Text>
          </View>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Description</Text>
            <Text style={[styles.sectionText, { color: themeColors.textSecondary }]}>{expense.description}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20, justifyContent: 'space-between' },
  backBtn: { padding: 8 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  content: { padding: 20 },
  card: { borderWidth: 1, borderRadius: 20, padding: 20 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  meta: { fontSize: 14, marginBottom: 24 },
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 16, fontWeight: '600' },
  section: { marginTop: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  sectionText: { fontSize: 14, lineHeight: 20 }
});
