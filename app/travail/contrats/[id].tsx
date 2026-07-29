import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import api from '@/services/api-service';
import * as Sharing from 'expo-sharing';
import { cacheDirectory, writeAsStringAsync, EncodingType } from 'expo-file-system/legacy';

const TABS = ['Infos', 'Historique', 'Fichiers'];

export default function ContractDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme];
  const [activeTab, setActiveTab] = useState('Infos');
  const [loading, setLoading] = useState(true);
  const [contract, setContract] = useState<any>(null);
  const [downloading, setDownloading] = useState(false);

  const fetchContractDetails = async () => {
    try {
      const response = await api.get(`/contracts/${id}`);
      setContract(response.data);
    } catch (error) {
      console.error('Erreur chargement détails contrat:', error);
      Alert.alert('Erreur', 'Impossible de charger les détails du contrat.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractDetails();
  }, [id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Actif': return '#2ecc71';
      case 'Expiré': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const handleOpenFile = (fileUrl: string) => {
    if (!fileUrl) return;
    Linking.openURL(fileUrl).catch(() => {
      Alert.alert('Erreur', 'Impossible d\'ouvrir le fichier.');
    });
  };

  /**
   * Télécharge le contrat en PDF depuis l'API Laravel (même rendu que le backend web).
   * L'API retourne le PDF encodé en base64 ; on l'écrit dans le cache local
   * puis on ouvre la boîte de partage/affichage native.
   */
  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const response = await api.get(`/contracts/${id}/download`);
      const { filename, data: base64 } = response.data;

      // Écriture du PDF dans le répertoire de cache de l'app
      const fileUri = cacheDirectory + (filename || `contrat-${id}.pdf`);
      await writeAsStringAsync(fileUri, base64, {
        encoding: EncodingType.Base64,
      });

      // Vérification que le partage est disponible sur l'appareil
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Ouvrir / Partager le contrat PDF',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Info', `Fichier sauvegardé ici : ${fileUri}`);
      }
    } catch (error: any) {
      console.error('Erreur téléchargement PDF:', error.response?.data || error.message);
      Alert.alert('Erreur', 'Impossible de télécharger le PDF. Vérifiez votre connexion.');
    } finally {
      setDownloading(false);
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color="#FFCC00" />
        </View>
      );
    }

    if (!contract) {
      return (
        <View style={styles.emptyState}>
          <Text style={{ color: themeColors.textSecondary }}>Contrat introuvable</Text>
        </View>
      );
    }

    if (activeTab === 'Infos') {
      return (
        <View style={styles.tabContent}>
          {/* Card: Main Info */}
          <View style={[styles.infoCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
            <View style={styles.infoRow}>
              <Ionicons name="document-text-outline" size={20} color={themeColors.accent} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>N° de Contrat</Text>
                <Text style={[styles.infoText, { color: themeColors.text }]}>CONT#{contract.contract_number}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="pricetag-outline" size={20} color={themeColors.accent} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>Type de Contrat</Text>
                <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.type}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color={themeColors.accent} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>Date de début</Text>
                <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.start_date}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color={themeColors.accent} />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>Date de fin</Text>
                <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.end_date}</Text>
              </View>
            </View>

            {contract.description ? (
              <View style={styles.infoRow}>
                <Ionicons name="information-circle-outline" size={20} color={themeColors.accent} />
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Description</Text>
                  <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.description}</Text>
                </View>
              </View>
            ) : null}

            {contract.contract_note ? (
              <View style={styles.infoRow}>
                <Ionicons name="bookmark-outline" size={20} color={themeColors.accent} />
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Notes de contrat</Text>
                  <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.contract_note}</Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Card: Contact / Address Info (if available) */}
          {(contract.cell || contract.office || contract.city || contract.alternate_address) && (
            <View style={[styles.infoCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border, marginTop: 15 }]}>
              <Text style={[styles.cardTitle, { color: themeColors.text }]}>Coordonnées de livraison</Text>

              {contract.cell ? (
                <View style={styles.infoRow}>
                  <Ionicons name="phone-portrait-outline" size={20} color={themeColors.accent} />
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Cellulaire</Text>
                    <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.cell}</Text>
                  </View>
                </View>
              ) : null}

              {contract.office ? (
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={20} color={themeColors.accent} />
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Bureau</Text>
                    <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.office}</Text>
                  </View>
                </View>
              ) : null}

              {contract.alternate_address ? (
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={20} color={themeColors.accent} />
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Adresse Alternative</Text>
                    <Text style={[styles.infoText, { color: themeColors.text }]}>{contract.alternate_address}</Text>
                  </View>
                </View>
              ) : null}

              {(contract.city || contract.state || contract.country) ? (
                <View style={styles.infoRow}>
                  <Ionicons name="earth-outline" size={20} color={themeColors.accent} />
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Localisation</Text>
                    <Text style={[styles.infoText, { color: themeColors.text }]}>
                      {[contract.city, contract.state, contract.country, contract.postal_code].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </View>
      );
    }

    if (activeTab === 'Historique') {
      const history = contract.renew_history || [];
      if (history.length === 0) {
        return (
          <View style={styles.emptyState}>
            <Ionicons name="git-branch-outline" size={48} color={themeColors.textSecondary} />
            <Text style={{ color: themeColors.textSecondary, marginTop: 10 }}>Aucun historique de renouvellement</Text>
          </View>
        );
      }

      return (
        <View style={styles.tabContent}>
          {history.map((item: any, index: number) => (
            <View key={item.id || index} style={[styles.historyCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}>
              <View style={styles.historyHeader}>
                <View style={styles.timelinePoint} />
                <Text style={[styles.historyDate, { color: themeColors.text }]}>
                  Du {item.start_date} au {item.end_date}
                </Text>
              </View>
              <View style={styles.historyBody}>
                <Text style={styles.historyLabel}>Valeur du contrat :</Text>
                <Text style={[styles.historyValue, { color: themeColors.text }]}>{item.amount}</Text>
                <Text style={styles.historyMeta}>
                  Renouvelé par : {item.renewed_by} {item.created_at ? `le ${item.created_at}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </View>
      );
    }

    if (activeTab === 'Fichiers') {
      const files = contract.files || [];
      if (files.length === 0) {
        return (
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={48} color={themeColors.textSecondary} />
            <Text style={{ color: themeColors.textSecondary, marginTop: 10 }}>Aucun fichier joint</Text>
          </View>
        );
      }

      return (
        <View style={styles.tabContent}>
          {files.map((file: any) => (
            <TouchableOpacity 
              key={file.id} 
              style={[styles.fileCard, { backgroundColor: themeColors.cardBackground, borderColor: themeColors.border }]}
              onPress={() => handleOpenFile(file.file_url)}
            >
              <View style={styles.fileIconContainer}>
                <Ionicons name="document-attach-outline" size={24} color="#3498db" />
              </View>
              <View style={styles.fileDetails}>
                <Text style={[styles.fileName, { color: themeColors.text }]} numberOfLines={1}>
                  {file.filename}
                </Text>
                <Text style={styles.fileSize}>{formatBytes(parseInt(file.size))}</Text>
              </View>
              <Ionicons name="download-outline" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    return null;
  };

  const handleActionsMenu = () => {
    Alert.alert(
      'Actions du Contrat',
      'Choisissez une action à effectuer.',
      [
        {
          text: 'Télécharger le contrat (PDF)',
          onPress: handleDownloadPdf,
        },
        {
          text: 'Supprimer le contrat',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirmation',
              'Voulez-vous vraiment supprimer ce contrat ? Cette action est irréversible.',
              [
                { text: 'Annuler', style: 'cancel' },
                {
                  text: 'Supprimer',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await api.delete(`/contracts/${id}`);
                      Alert.alert('Succès', 'Contrat supprimé avec succès.');
                      router.back();
                    } catch (error) {
                      console.error('Erreur suppression:', error);
                      Alert.alert('Erreur', 'Impossible de supprimer le contrat.');
                    }
                  }
                }
              ]
            );
          }
        },
        { text: 'Annuler', style: 'cancel' }
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Mini Header / Back */}
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFCC00" />
        </TouchableOpacity>
        <Text style={styles.topNavTitle} numberOfLines={1}>
          {contract ? `Contrat CONT#${contract.contract_number}` : 'Détails du Contrat'}
        </Text>
        <TouchableOpacity onPress={handleActionsMenu} style={{ width: 40, alignItems: 'flex-end', justifyContent: 'center' }}>
          {downloading
            ? <ActivityIndicator size="small" color="#FFCC00" />
            : <Ionicons name="ellipsis-vertical" size={24} color="#FFCC00" />}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 50 }}>
        {/* Profile Card Header */}
        <View style={[styles.profileHeader, { backgroundColor: '#181818' }]}>
          <View style={[styles.avatarLarge, { backgroundColor: 'rgba(255, 204, 0, 0.1)' }]}>
            <Ionicons name="document-text" size={44} color="#FFCC00" />
          </View>

          <Text style={styles.contractSubject} numberOfLines={2}>
            {contract?.subject || 'Chargement...'}
          </Text>

          <Text style={styles.clientName}>
            {contract?.client_name || 'Client...'}
          </Text>

          {contract ? (
            <View style={styles.badgesRow}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(contract.status) + '15' }]}>
                <Text style={[styles.statusText, { color: getStatusColor(contract.status) }]}>
                  {contract.status}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Amount Badge */}
          {contract?.amount ? (
            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Montant global</Text>
              <Text style={styles.amountValue}>{contract.amount}</Text>
            </View>
          ) : null}
        </View>

        {/* Custom Tabs */}
        <View style={styles.tabsContainer}>
          {TABS.map((tab) => (
            <TouchableOpacity 
              key={tab} 
              onPress={() => setActiveTab(tab)}
              style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
            >
              <Text style={[styles.tabButtonText, { color: activeTab === tab ? '#FFCC00' : '#888' }]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {renderContent()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topNav: {
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#181818',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  topNavTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' },
  profileHeader: {
    paddingTop: 30,
    paddingBottom: 35,
    alignItems: 'center',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  avatarLarge: {
    width: 90,
    height: 90,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  contractSubject: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFF',
    textAlign: 'center',
    paddingHorizontal: 25,
    marginBottom: 8,
  },
  clientName: {
    fontSize: 14,
    color: '#aaa',
    fontWeight: '600',
    marginBottom: 15,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 25,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  amountContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 25,
    minWidth: '60%',
  },
  amountLabel: { fontSize: 11, color: '#aaa', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  amountValue: { fontSize: 18, fontWeight: '900', color: '#FFCC00' },
  // Tabs styles
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 25,
    paddingHorizontal: 25,
  },
  tabButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  tabButtonActive: {
    backgroundColor: '#181818',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  // Tab Content styles
  tabContent: {
    paddingHorizontal: 25,
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 18,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 15,
    marginVertical: 10,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  infoText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  // Timeline/History styles
  historyCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  timelinePoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFCC00',
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '700',
  },
  historyBody: {
    paddingLeft: 20,
  },
  historyLabel: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
    marginBottom: 2,
  },
  historyValue: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  historyMeta: {
    fontSize: 11,
    color: '#888',
  },
  // Fichiers/Files styles
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  fileIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(52, 152, 219, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  fileDetails: {
    flex: 1,
    marginRight: 10,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '700',
  },
  fileSize: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
});
