import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Tontine } from '@/lib/types';

/**
 * Couche de persistance. Aujourd'hui les données restent sur l'appareil ;
 * pour passer à un backend, il suffit de remplacer ces deux fonctions par des appels API.
 */
const CLE = 'tontines:v1';

export async function chargerTontines(): Promise<Tontine[]> {
  try {
    const brut = await AsyncStorage.getItem(CLE);
    if (!brut) return [];
    const data = JSON.parse(brut);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function sauvegarderTontines(tontines: Tontine[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CLE, JSON.stringify(tontines));
  } catch {
    // Stockage indisponible (navigateur restreint) : les données restent en mémoire pour la session.
  }
}

export function nouvelId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
