import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { parseISO, formatDate } from '@/lib/dates';
import { beneficiaire, echeancesFutures, formatMontant } from '@/lib/tontine';
import type { Tontine } from '@/lib/types';

/** Rappels locaux : la veille de chaque échéance à 9 h, plus le jour même à 8 h. */

const supporte = Platform.OS !== 'web';

if (supporte) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function demanderAutorisation(): Promise<boolean> {
  if (!supporte) return false;
  const actuel = await Notifications.getPermissionsAsync();
  if (actuel.granted) return true;
  const demande = await Notifications.requestPermissionsAsync();
  return demande.granted;
}

async function annulerRappels(tontineId: string): Promise<void> {
  const planifies = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planifies
      .filter((n) => n.content.data?.tontineId === tontineId)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

function dateLocale(iso: string, joursAvant: number, heure: number): Date {
  const d = parseISO(iso);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - joursAvant, heure, 0, 0);
}

/** Replanifie (ou supprime) les rappels d'une tontine selon son état actuel. */
export async function synchroniserRappels(t: Tontine): Promise<void> {
  if (!supporte) return;
  await annulerRappels(t.id);
  if (!t.rappelsActifs) return;

  const maintenant = new Date();
  // iOS limite à 64 notifications planifiées : on se limite aux 5 prochaines échéances.
  for (const { tour, date } of echeancesFutures(t).slice(0, 5)) {
    const nomBenef = beneficiaire(t, tour)?.nom ?? '—';
    const montant = formatMontant(t.montantCotisation, t.devise);
    const rappels = [
      { quand: dateLocale(date, 1, 9), titre: `${t.nom} : échéance demain`, corps: `Cotisation de ${montant} due le ${formatDate(date)}. Bénéficiaire : ${nomBenef}.` },
      { quand: dateLocale(date, 0, 8), titre: `${t.nom} : échéance aujourd'hui`, corps: `Pensez à verser ${montant}. Bénéficiaire du tour ${tour + 1} : ${nomBenef}.` },
    ];
    for (const r of rappels) {
      if (r.quand <= maintenant) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: r.titre, body: r.corps, data: { tontineId: t.id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.quand },
      });
    }
  }
}

export async function supprimerRappels(tontineId: string): Promise<void> {
  if (supporte) await annulerRappels(tontineId);
}

export const rappelsDisponibles = supporte;
