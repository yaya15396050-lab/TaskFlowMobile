import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { aujourdhui } from '@/lib/dates';
import { echangerOrdre, paiementDe, penalitePour } from '@/lib/tontine';
import type { MoyenPaiement, Tontine } from '@/lib/types';
import { synchroniserRappels, supprimerRappels } from '@/services/rappels';
import { chargerTontines, nouvelId, sauvegarderTontines } from '@/services/stockage';

export type NouvelleTontine = Omit<Tontine, 'id' | 'paiements' | 'toursVerses' | 'creeLe'>;

export interface DetailsPaiement {
  date?: string;
  moyen?: MoyenPaiement;
  reference?: string;
}

export type ParametresPaiement = Pick<Tontine, 'telephoneTresorier' | 'indicatif'>;

interface TontinesContextValue {
  tontines: Tontine[];
  chargement: boolean;
  obtenir: (id: string) => Tontine | undefined;
  creer: (data: NouvelleTontine) => Promise<Tontine>;
  supprimer: (id: string) => Promise<void>;
  enregistrerPaiement: (tontineId: string, membreId: string, tour: number, details?: DetailsPaiement) => Promise<void>;
  modifierParametresPaiement: (tontineId: string, parametres: ParametresPaiement) => Promise<void>;
  annulerPaiement: (tontineId: string, membreId: string, tour: number) => Promise<void>;
  basculerVersement: (tontineId: string, tour: number) => Promise<void>;
  echangerPlaces: (tontineId: string, i: number, j: number) => Promise<void>;
  definirRappels: (tontineId: string, actifs: boolean) => Promise<void>;
}

const TontinesContext = createContext<TontinesContextValue | null>(null);

export function TontinesProvider({ children }: { children: React.ReactNode }) {
  const [tontines, setTontines] = useState<Tontine[]>([]);
  const [chargement, setChargement] = useState(true);
  // Référence toujours à jour pour enchaîner plusieurs mutations sans état périmé.
  const ref = useRef<Tontine[]>([]);

  useEffect(() => {
    chargerTontines()
      .then((data) => {
        ref.current = data;
        setTontines(data);
      })
      .finally(() => setChargement(false));
  }, []);

  const appliquer = useCallback(async (suivant: Tontine[]) => {
    ref.current = suivant;
    setTontines(suivant);
    await sauvegarderTontines(suivant);
  }, []);

  const modifier = useCallback(
    async (id: string, fn: (t: Tontine) => Tontine) => {
      let modifiee: Tontine | undefined;
      const suivant = ref.current.map((t) => (t.id === id ? (modifiee = fn(t)) : t));
      await appliquer(suivant);
      return modifiee;
    },
    [appliquer],
  );

  const value = useMemo<TontinesContextValue>(
    () => ({
      tontines,
      chargement,
      obtenir: (id) => tontines.find((t) => t.id === id),

      creer: async (data) => {
        const t: Tontine = { ...data, id: nouvelId(), paiements: [], toursVerses: [], creeLe: aujourdhui() };
        await appliquer([t, ...ref.current]);
        synchroniserRappels(t).catch(() => {});
        return t;
      },

      supprimer: async (id) => {
        await appliquer(ref.current.filter((t) => t.id !== id));
        supprimerRappels(id).catch(() => {});
      },

      enregistrerPaiement: async (tontineId, membreId, tour, details = {}) => {
        const date = details.date ?? aujourdhui();
        const reference = details.reference?.trim() || undefined;
        await modifier(tontineId, (t) => {
          if (paiementDe(t, membreId, tour)) return t;
          return {
            ...t,
            paiements: [
              ...t.paiements,
              {
                id: nouvelId(),
                membreId,
                tour,
                montant: t.montantCotisation,
                penalite: penalitePour(t, tour, date),
                date,
                moyen: details.moyen,
                reference,
              },
            ],
          };
        });
      },

      annulerPaiement: async (tontineId, membreId, tour) => {
        await modifier(tontineId, (t) => ({
          ...t,
          paiements: t.paiements.filter((p) => !(p.membreId === membreId && p.tour === tour)),
        }));
      },

      basculerVersement: async (tontineId, tour) => {
        const t = await modifier(tontineId, (t) => ({
          ...t,
          toursVerses: t.toursVerses.includes(tour)
            ? t.toursVerses.filter((x) => x !== tour)
            : [...t.toursVerses, tour].sort((a, b) => a - b),
        }));
        if (t) synchroniserRappels(t).catch(() => {});
      },

      modifierParametresPaiement: async (tontineId, parametres) => {
        await modifier(tontineId, (t) => ({
          ...t,
          telephoneTresorier: parametres.telephoneTresorier?.trim() || undefined,
          indicatif: parametres.indicatif?.replace(/\D/g, '') || undefined,
        }));
      },

      echangerPlaces: async (tontineId, i, j) => {
        const t = await modifier(tontineId, (t) => echangerOrdre(t, i, j) ?? t);
        // Les rappels citent le bénéficiaire : on les replanifie.
        if (t) synchroniserRappels(t).catch(() => {});
      },

      definirRappels: async (tontineId, actifs) => {
        const t = await modifier(tontineId, (t) => ({ ...t, rappelsActifs: actifs }));
        if (t) await synchroniserRappels(t);
      },
    }),
    [tontines, chargement, appliquer, modifier],
  );

  return <TontinesContext.Provider value={value}>{children}</TontinesContext.Provider>;
}

export function useTontines(): TontinesContextValue {
  const ctx = useContext(TontinesContext);
  if (!ctx) throw new Error('useTontines doit être utilisé dans <TontinesProvider>');
  return ctx;
}
