# Tontine — application mobile de gestion de tontines rotatives

Application Expo (React Native, TypeScript) autonome, indépendante de TaskFlow Mobile.

## Fonctionnalités

- **Groupes et membres** : création d'une tontine (montant, devise, fréquence hebdomadaire / toutes les 2 semaines / mensuelle, première échéance, pénalité de retard), membres avec téléphone, ordre de passage modifiable ou tiré au sort.
- **Cotisations et retards** : pour chaque tour, enregistrement des paiements avec le moyen utilisé (espèces, Orange Money, Wave, MTN MoMo, Moov Money) et la référence de transaction, pénalité appliquée automatiquement après l'échéance, annulation possible, versement de la cagnotte au bénéficiaire.
- **Relances et reçus** : message de relance prêt à envoyer par WhatsApp ou SMS (montant, échéance, numéro Mobile Money du trésorier), message d'état du tour pour le groupe, reçu de paiement à envoyer au membre. Les paiements eux-mêmes se font hors de l'app, vers le trésorier.
- **Tableau de bord** : totaux collectés / versés / pénalités / impayés, tour en cours et prochain bénéficiaire, calendrier des tours, liste des impayés, bilan par membre.
- **Rappels et rapports** : notifications locales la veille (9 h) et le jour de l'échéance (8 h) ; relevé PDF partageable (WhatsApp, e-mail…).

## Lancer

```bash
cd tontine-app
npm install
npx expo start      # puis Expo Go sur le téléphone, ou touche "w" pour le web
npm test            # tests de la logique métier
npm run typecheck
```

## Architecture

```
app/                       Écrans (expo-router)
  index.tsx                Accueil : tableau de bord global + liste des tontines
  tontine/nouvelle.tsx     Création
  tontine/[id]/index.tsx   Détail d'une tontine
  tontine/[id]/tour/[tour].tsx  Cotisations d'un tour + versement
context/TontinesContext.tsx  État global et actions
lib/                       Logique métier pure (calendrier, statuts, pénalités, stats) + tests
lib/paiement.ts            Moyens de paiement, numéros internationaux, messages de relance et reçus
components/feuilles.tsx    Panneaux : saisie de paiement, détail/reçu, envoi WhatsApp/SMS
services/stockage.ts       Persistance (AsyncStorage, sur l'appareil)
services/rappels.ts        Notifications locales (expo-notifications)
services/rapport.ts        Relevé PDF (expo-print + expo-sharing)
components/ui.tsx          Composants d'interface
```

## Règles de gestion

- Un tour par membre ; au tour *n*, le *n*-ième membre de la liste reçoit la cagnotte (cotisation × nombre de membres).
- Échéance du tour *n* = première échéance + *n* périodes (fin de mois gérée : 31 janv. → 28 févr.).
- Une cotisation non payée après son échéance est « en retard » ; payée en retard, elle porte la pénalité fixe.
- Le tour en cours est le premier dont la cagnotte n'a pas encore été versée.

## Données

Les données sont stockées **uniquement sur le téléphone** (pas de compte, pas de serveur).
Pour partager une tontine entre plusieurs téléphones, il faudra un backend : seules les fonctions de
`services/stockage.ts` sont à remplacer par des appels API.
