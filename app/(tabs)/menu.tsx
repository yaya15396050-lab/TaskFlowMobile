import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { usePermissions } from '@/hooks/use-permissions';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  color: string;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function MenuScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];
  const [userData, setUserData] = useState<any>(null);
  const { can, isAdmin, isClient, isEmployee, isOperational, isApporteur, loading, refresh } = usePermissions();

  useEffect(() => {
    const loadUserData = async () => {
      const data = await SecureStore.getItemAsync('user_data');
      if (data) setUserData(JSON.parse(data));
    };
    loadUserData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Construit dynamiquement les sections selon les permissions
  const MENU_SECTIONS: MenuSection[] = useMemo(() => {
    const admin = isAdmin();
    const client = isClient();

    const sections: MenuSection[] = [];

    // ── CLIENTÈLE ────────────────────────────────────────────
    const clienteleItems: MenuItem[] = [];
    // Employés et stagiaires ont accès par défaut à la liste clients
    if (admin || isOperational() || can('view_clients'))
      clienteleItems.push({ id: 'clients', label: 'Liste clients', icon: 'business-outline', color: '#3498db' });
    if (admin || isOperational() || can('view_clients') || client)
      clienteleItems.push({ id: 'tax', label: 'Situations fiscales', icon: 'document-text-outline', color: '#e67e22' });
    if (admin || isOperational() || can('view_clients') || client)
      clienteleItems.push({ id: 'social', label: 'Situations sociales', icon: 'people-circle-outline', color: '#9b59b6' });
    if (clienteleItems.length > 0) sections.push({ title: 'Clientèle', items: clienteleItems });

    // ── RH & PERSONNEL ────────────────────────────────────
    const rhItems: MenuItem[] = [];
    // Employés/Stagiaires voient la liste des employés par défaut
    if (admin || isOperational() || can('view_employees'))
      rhItems.push({ id: 'employees', label: 'Employés', icon: 'people-outline', color: '#2ecc71' });
    if (admin || can('view_attendance') || isEmployee())
      rhItems.push({ id: 'attendance', label: 'Présence', icon: 'time-outline', color: '#1abc9c' });
    if (admin || can('view_leave') || isEmployee())
      rhItems.push({ id: 'leaves', label: 'Permissions / Congés', icon: 'briefcase-outline', color: '#e74c3c' });
    if (rhItems.length > 0) sections.push({ title: 'RH & Personnel', items: rhItems });

    // ── TRAVAIL ───────────────────────────────────────────────
    const travailItems: MenuItem[] = [];
    // Employés/Stagiaires ont accès aux contrats par défaut
    if (admin || isOperational() || can('view_contract'))
      travailItems.push({ id: 'contracts', label: 'Contrats', icon: 'document-attach-outline', color: '#3498db' });
    if (admin || can('view_projects') || isEmployee())
      travailItems.push({ id: 'diligences', label: 'Diligences', icon: 'briefcase-outline', color: '#27ae60' });
    // Toutes les tâches sont visibles pour les employés et stagiaires
    if (admin || isOperational() || can('view_tasks') || isApporteur())
      travailItems.push({ id: 'tasks', label: 'Tâches', icon: 'checkmark-circle-outline', color: '#8e44ad' });
    if (admin || can('view_notes') || isEmployee())
      travailItems.push({ id: 'notes', label: 'Notes / Espace de travail', icon: 'create-outline', color: '#f39c12' });
    if (admin || can('view_knowledgebase'))
      travailItems.push({ id: 'knowledge', label: 'Base de connaissances', icon: 'book-outline', color: '#9b59b6' });
    if (travailItems.length > 0) sections.push({ title: 'Travail', items: travailItems });

    // ── FINANCE ──────────────────────────────────────────────
    const financeItems: MenuItem[] = [];
    if (admin || can('view_invoices'))
      financeItems.push({ id: 'invoices', label: 'Factures', icon: 'receipt-outline', color: '#f1c40f' });
    // Employés/Stagiaires voient les dépenses par défaut
    if (admin || isOperational() || can('view_expenses'))
      financeItems.push({ id: 'expenses', label: 'Dépenses', icon: 'wallet-outline', color: '#e74c3c' });
    // États Financiers : employés/stagiaires y ont accès
    if (admin || isOperational() || can('view_finance_dashboard') || can('view_finance_report'))
      financeItems.push({ id: 'financial', label: 'États Financiers', icon: 'bar-chart-outline', color: '#27ae60' });
    // Trésorerie : employés/stagiaires y ont accès
    if (admin || isOperational() || can('view_bankaccount'))
      financeItems.push({ id: 'treasury', label: 'Trésorerie', icon: 'card-outline', color: '#2ecc71' });
    // Produits & Services : employés/stagiaires y ont accès
    if (admin || isOperational() || can('view_product'))
      financeItems.push({ id: 'products', label: 'Produits & Services', icon: 'basket-outline', color: '#3498db' });
    if (financeItems.length > 0) sections.push({ title: 'Finance', items: financeItems });

    // ── COMMUNICATION ─────────────────────────────────────────
    const commItems: MenuItem[] = [];
    if (admin || can('view_messages') || isEmployee()) {
      commItems.push({ id: 'messages', label: 'Messages', icon: 'chatbubbles-outline', color: '#e74c3c' });
    }
    if (commItems.length > 0) {
      sections.push({
        title: 'Communication',
        items: commItems,
      });
    }

    // ── PRÉFÉRENCES ───────────────────────────────────────────
    sections.push({
      title: 'Préférences',
      items: [
        { id: 'settings', label: 'Paramètres', icon: 'settings-outline', color: '#95a5a6' },
        { id: 'logout', label: 'Se déconnecter', icon: 'power-outline', color: '#c0392b' },
      ],
    });

    return sections;
  }, [can, isAdmin, isClient, isEmployee, isOperational, isApporteur, loading]);

  const handleMenuPress = (id: string) => {
    switch (id) {
      case 'messages':      router.push('/messages'); break;
      case 'clients':       router.push('/clients'); break;
      case 'tax':           router.push('/clients/situations-fiscales'); break;
      case 'social':        router.push('/clients/situations-sociales'); break;
      case 'invoices':      router.push('/finance/factures'); break;
      case 'employees':     router.push('/rh/employes'); break;
      case 'attendance':    router.push('/rh/presences'); break;
      case 'leaves':        router.push('/rh/permissions'); break;
      case 'contracts':     router.push('/travail/contrats' as any); break;
      case 'diligences':    router.push('/travail/diligences' as any); break;
      case 'tasks':         router.push('/travail/tasks' as any); break;
      case 'notes':         router.push('/travail/notes' as any); break;
      case 'financial':     router.push('/finance/etats-financiers' as any); break;
      case 'knowledge':     router.push('/travail/knowledge-base' as any); break;
      case 'expenses':      router.push('/finance/depenses'); break;
      case 'treasury':      router.push('/finance/tresorerie'); break;
      case 'products':      router.push('/finance/products-services'); break;
      case 'settings':      router.push('/user/profile-settings'); break;
      case 'logout':
        Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Déconnexion',
            style: 'destructive',
            onPress: async () => {
              await SecureStore.deleteItemAsync('user_token').catch(() => {});
              await SecureStore.deleteItemAsync('user_data').catch(() => {});
              await SecureStore.deleteItemAsync('user_permissions').catch(() => {});
              router.replace('/login');
            },
          },
        ]);
        break;
      default:
        Alert.alert('Info', 'Cette section sera disponible dans la prochaine mise à jour.');
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' }}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Profil Header */}
      <View style={[styles.profileCard, { backgroundColor: '#181818' }]}>
        <View style={styles.profileInfo}>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => router.push('/user/profile-settings')}
          >
            {userData?.avatar ? (
              <Image source={{ uri: userData.avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {userData?.name?.substring(0, 2).toUpperCase() || 'TF'}
              </Text>
            )}
          </TouchableOpacity>
          <View>
            <Text style={styles.userName}>{userData?.name || 'Utilisateur'}</Text>
            <Text style={styles.userRole}>
              {typeof userData?.role === 'string' 
                ? userData.role 
                : (userData?.role?.display_name || userData?.role?.name || 'Employé')}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push('/user/profile-settings')}
        >
          <Ionicons name="pencil" size={16} color="#FFCC00" />
        </TouchableOpacity>
      </View>

      {/* Sections de Menu */}
      <View style={styles.menuContent}>
        {MENU_SECTIONS.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
              {section.title}
            </Text>
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border },
              ]}
            >
              {section.items.map((item, itemIdx) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => handleMenuPress(item.id)}
                  style={[
                    styles.menuItem,
                    itemIdx < section.items.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: themeColors.border,
                    },
                  ]}
                >
                  <View style={[styles.iconBg, { backgroundColor: item.color + '15' }]}>
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <Text style={[styles.menuLabel, { color: themeColors.text }]}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={themeColors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.versionText}>Version 5.4.7</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileCard: {
    paddingTop: 60,
    paddingHorizontal: 25,
    paddingBottom: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
  },
  profileInfo: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFCC00',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { fontSize: 20, fontWeight: '900', color: '#000' },
  userName: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  userRole: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '600' },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: { padding: 25 },
  section: { marginBottom: 30 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 5,
  },
  sectionCard: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 15 },
  iconBg: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  versionText: { textAlign: 'center', color: '#999', fontSize: 11, marginBottom: 40, fontWeight: '600' },
});
