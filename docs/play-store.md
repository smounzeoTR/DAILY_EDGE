# Google Play Console : fiche et formulaires

Réponses à reporter dans Google Play Console pour `com.trasenel.dailyedge`. Elles décrivent la V1 (lot 11). Elles sont à revoir dès qu'une collecte change (nouveau prestataire, nouvel événement de mesure d'audience).

Règle de rédaction : jamais « gratuit » ni « free » pour l'app. Seul l'essai de 14 jours est « offert ».

## 1. Compte et application

- **Type de compte** : organisation (Trasenel). Un compte personnel créé récemment doit d'abord faire un test fermé de 12 testeurs pendant 14 jours avant de pouvoir publier en production : à vérifier dans Play Console > Tableau de bord.
- **Nom de l'app** : Daily Edge.
- **Langue par défaut** : français (France). Traduction : anglais (Royaume-Uni et États-Unis).
- **App ou jeu** : application. **Payante ou téléchargement sans frais** : choisir l'option « sans frais » (c'est le prix du téléchargement imposé par Google ; l'accès se fait par abonnement intégré). Ne jamais reprendre ce mot dans les textes.
- **Catégorie** : Productivité. **Tags** : développement personnel, habitudes, productivité.
- **Coordonnées** : `contact@dailyedge.fr`, site `https://dailyedge.fr`.
- **Politique de confidentialité** : `https://dailyedge.fr/confidentialite`.
- **Suppression du compte** (obligatoire) : `https://dailyedge.fr/supprimer-mon-compte`. Dans l'app : Réglages > Supprimer mon compte.

## 2. Fiche du Store

### Français

**Titre (30 caractères max.)** : `Daily Edge : coach quotidien`

**Description courte (80 caractères max.)** : `Un principe, un exercice, trois habitudes. 10 minutes par jour, ajustées le soir.`

**Description complète**

> Tu as lu les livres. Maintenant, applique-les.
>
> Daily Edge transforme les grands livres de réussite (Hill, Kiyosaki, Clear, Covey…) en un rituel de 10 minutes par jour :
>
> • Un principe, expliqué simplement, avec sa source.
> • Un exercice concret à faire aujourd'hui.
> • De petites habitudes, à cocher en un geste.
> • Un check-in du soir : ton énergie et ton temps du lendemain ajustent le plan.
>
> Un programme de 28 jours adapté à ta situation (entrepreneur, salarié, étudiant, en reconversion) te fait avancer pas à pas vers ton objectif. Une journée chargée ? Une version courte suffit. Une série interrompue ? On reprend simplement, sans culpabiliser.
>
> Deux formules, après 14 jours de Premium offerts, sans carte bancaire :
> • Standard : le rituel quotidien complet, 3 habitudes et leur carnet, le programme recommandé, la bibliothèque de lancement, ta progression sur 7 jours et le bilan chiffré de ta semaine.
> • Premium : tout Standard, plus 6 habitudes, les 4 programmes, tous les nouveaux contenus, ta progression complète, le bilan de la semaine rédigé par l'IA et Coach Edge, ton assistant.
>
> Tes données sont hébergées dans l'Union européenne et ne sont jamais revendues. Tes notes et tes réflexions ne sont jamais lues par l'IA. Export et suppression de ton compte en quelques gestes.
>
> Daily Edge est un outil de développement personnel réservé aux adultes. Ce n'est pas un service médical.
>
> Abonnements renouvelés automatiquement, résiliables à tout moment dans Google Play. Conditions : https://dailyedge.fr/cgu et https://dailyedge.fr/cgv

### English

**Title**: `Daily Edge: daily coach`

**Short description**: `One principle, one exercise, three habits. 10 minutes a day, adjusted each night.`

**Full description**

> You've read the books. Now put them into practice.
>
> Daily Edge turns the great success books (Hill, Kiyosaki, Clear, Covey…) into a 10-minute daily ritual:
>
> • One principle, explained simply, with its source.
> • One concrete exercise to do today.
> • Small habits, ticked off in one tap.
> • An evening check-in: your energy and tomorrow's time adjust the plan.
>
> A 28-day program matched to your situation (founder, employee, student, career change) moves you towards your goal step by step. Busy day? A short version is enough. Missed a day? Just pick it up again, no guilt.
>
> Two plans, after a 14-day Premium trial with no card required:
> • Standard: the complete daily ritual, 3 habits and their journal, the recommended program, the launch library, your 7-day progress and your weekly figures.
> • Premium: everything in Standard, plus 6 habits, all 4 programs, every new piece of content, your full progress, an AI-written weekly review and Coach Edge, your assistant.
>
> Your data is hosted in the European Union and never sold. Your notes and reflections are never read by the AI. Export or delete your account in a few taps.
>
> Daily Edge is a personal development tool for adults. It is not a medical service.
>
> Subscriptions renew automatically and can be cancelled at any time in Google Play. Terms: https://dailyedge.fr/en/terms and https://dailyedge.fr/en/terms-of-sale

### Visuels

- **Icône** : 512 × 512 px, générée par `node scripts/app-icon/generate.mjs` (symbole de `docs/identite-visuelle.md`).
- **Image de présentation** : 1024 × 500 px, fond bleu électrique `#2F5BFF`, logo et accroche « Tu as lu les livres. Maintenant, applique-les. ».
- **Captures de téléphone** : 4 à 8, au format 9:16 (1080 × 1920 px au moins), dans l'ordre : Aujourd'hui, plan ajusté, habitudes, Coach Edge, progression, bilan. Les captures iOS (`npm run seed:demo`, puis `app/e2e/site-screenshots.yaml`) peuvent servir de base, recadrées au format Android.

## 3. Contenu de l'application

### Accès à l'application

« Tout ou partie de l'application est soumise à des restrictions ». Ajouter un accès :

- Nom : `Reviewer account`.
- Identifiant : la valeur de `REVIEW_ACCOUNT_EMAIL`. Mot de passe : la valeur de `REVIEW_ACCOUNT_PASSWORD` (`.env.production`, jamais dans le dépôt).
- Instructions : reprendre la note anglaise du § 5.

Le compte se prépare avec `npm run review:seed -- --env production --confirm-production` (voir `docs/app-store.md` § 4).

### Annonces

Non : l'app ne contient pas de publicité.

### Classification du contenu (questionnaire IARC)

- Catégorie : « Toutes les autres applications » (utilitaire, productivité).
- Violence, sexualité, langage grossier, substances contrôlées, jeux d'argent : non.
- Interaction entre utilisateurs : non. Partage de la position : non. Achats numériques : **oui** (abonnements et achat unique).
- Contenu généré par les utilisateurs partagé avec d'autres : non (les notes restent privées).

Classification attendue : PEGI 3 ou équivalent. L'âge minimum est fixé à part (public cible).

### Public cible

- Tranche d'âge : **18 ans et plus** uniquement.
- L'app n'attire pas les enfants (aucun élément destiné aux enfants).
- Rappel : les CGU réservent l'app aux adultes et l'onboarding commence par la case obligatoire « J'ai 18 ans ou plus ».

### Applications de santé

Cocher « Mon application n'a pas de fonctionnalités liées à la santé » n'est pas exact : le check-in recueille l'humeur et l'énergie. Choisir « Bien-être » (« Wellness ») et préciser qu'il n'y a aucune fonction médicale.

### Application d'actualités, gouvernementale, financière : non.

## 4. Sécurité des données

- Données chiffrées en transit : **oui** (HTTPS).
- L'utilisateur peut demander la suppression de ses données : **oui** (dans l'app et sur `https://dailyedge.fr/supprimer-mon-compte`).
- Collecte ou partage par un SDK tiers à des fins publicitaires : **non**.

| Catégorie Google                                                   | Donnée dans Daily Edge                                              | Collectée | Partagée | Facultative        | Finalités                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------- | --------- | -------- | ------------------ | ------------------------------------------- |
| Informations personnelles > Adresse e-mail                         | connexion par code                                                  | Oui       | Non      | Non                | Fonctionnalités de l'app, gestion du compte |
| Informations personnelles > ID utilisateur                         | identifiant du compte (aussi transmis à RevenueCat pour les achats) | Oui       | Non      | Non                | Fonctionnalités de l'app, gestion du compte |
| Santé et remise en forme > Informations sur la santé               | humeur et énergie du check-in                                       | Oui       | Non      | Oui (consentement) | Fonctionnalités de l'app, personnalisation  |
| Messages > Autres messages intégrés à l'app                        | messages à Coach Edge                                               | Oui       | Non      | Oui                | Fonctionnalités de l'app                    |
| Fichiers et documents / Autre contenu généré                       | objectif, notes, réflexions                                         | Oui       | Non      | Oui                | Fonctionnalités de l'app, personnalisation  |
| Infos financières > Historique d'achats                            | abonnement en cours (lu par RevenueCat, aucune donnée de carte)     | Oui       | Non      | Non                | Fonctionnalités de l'app                    |
| Activité dans l'app > Interactions avec l'app                      | événements anonymes (app ouverte, exercice fait…)                   | Oui       | Non      | Oui (consentement) | Analyses                                    |
| Infos et performances de l'app > Journaux de plantage, diagnostics | erreurs (Sentry), sans identifiant ni texte saisi                   | Oui       | Non      | Non                | Analyses (stabilité)                        |

« Partagée » vaut non : au sens de Google, les prestataires qui traitent les données pour Daily Edge (hébergement, IA, RevenueCat, Sentry, PostHog) ne sont pas un partage.

À ne pas déclarer : position, contacts, photos et vidéos, fichiers audio, agenda, navigation web, identifiant publicitaire (bloqué dans `app.json`).

## 5. Note pour la vérification (anglais, à coller dans « Accès à l'application »)

> Daily Edge signs users in with a one-time code sent by e-mail. For your review, the account above signs in with a password instead: enter the e-mail address on the sign-in screen and tap "Get my code"; a password field then appears. The account is already set up with 11 days of history and Premium access.
>
> Subscriptions (Standard and Premium, monthly or annual) and the one-time "Founders" lifetime purchase use Google Play Billing, on the "Choose your plan" screen (Settings > My subscription > Change plan). "Restore purchases" is on the same screen. Account deletion: Settings > Delete my account, or https://dailyedge.fr/supprimer-mon-compte.
>
> The app is for adults (18+). It is a personal development coach, not a medical service.

Version française, pour mémoire :

> Daily Edge connecte ses utilisateurs par un code envoyé par e-mail. Pour la vérification, le compte ci-dessus se connecte par mot de passe : saisir l'adresse sur l'écran de connexion, toucher « Recevoir mon code », puis un champ de mot de passe apparaît. Le compte a déjà 11 jours d'historique et l'accès Premium.

## 6. Produits (Monétiser > Produits)

Voir aussi `docs/mise-en-ligne.md` § 5 bis (RevenueCat).

| Type            | ID produit            | Offre de base | Prix (France, TTC) | Remarque                                                                                                                                                        |
| --------------- | --------------------- | ------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Abonnement      | `de_standard_monthly` | `monthly`     | 7,99 €             | renouvellement mensuel                                                                                                                                          |
| Abonnement      | `de_standard_annual`  | `annual`      | 69 €               | renouvellement annuel                                                                                                                                           |
| Abonnement      | `de_premium_monthly`  | `monthly`     | 14,99 €            | renouvellement mensuel                                                                                                                                          |
| Abonnement      | `de_premium_annual`   | `annual`      | 119 €              | offre `janvier-1-pourcent` : 79 € la 1re année, nouveaux clients ; à activer le 4 janvier et désactiver le 1er février 2027 (Google ne programme pas les dates) |
| Produit intégré | `de_premium_lifetime` | —             | 249 €              | achat unique « Fondateurs »                                                                                                                                     |

Activer la période de grâce (7 jours) et la suspension de compte sur les abonnements : le serveur garde l'accès tant que RevenueCat signale la grâce.

**Testeurs de licence** : Play Console > Paramètres > Tests de licence, ajouter les comptes Google des testeurs. Les achats sont alors simulés (pas de débit) et les renouvellements accélérés. Le build doit venir de Google Play (piste de test interne), pas d'une installation directe.

## 7. Builds

- Recette : `cd app && npx eas-cli@latest build --platform android --profile preview` (AAB, `versionCode` incrémenté par EAS), puis `npx eas-cli@latest submit --platform android --profile preview --latest` (piste de test interne, en brouillon). La première soumission se fait à la main dans Play Console (glisser l'AAB) : Google n'accepte l'API qu'après un premier envoi.
- APK pour un émulateur ou un téléphone : `npx eas-cli@latest build --platform android --profile preview-apk`.
- Production : `npx eas-cli@latest build --platform android --profile production`.
- Soumission par EAS : créer un compte de service Google Cloud avec accès à Play Console, déposer sa clé JSON dans EAS (`npx eas-cli@latest credentials`, Android > Google Service Account), jamais dans le dépôt.
- Variable EAS à créer (environnements preview et production) : `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (clé publique `goog_…` de RevenueCat).

## 8. Émulateur et Maestro (contrôle local)

Prérequis, une seule fois (licences à accepter par toi) :

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk ANDROID_HOME=~/Library/Android/sdk
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
sdkmanager --licenses
sdkmanager "platform-tools" "emulator" "system-images;android-36;google_apis_playstore;arm64-v8a"
avdmanager create avd -n daily-edge -k "system-images;android-36;google_apis_playstore;arm64-v8a" -d pixel_8
```

Puis : `emulator -avd daily-edge &`, `cd app && npx expo start --go --android`, et les scénarios Maestro avec `-e APP_URL=exp://10.0.2.2:8081` (l'émulateur joint le Mac par `10.0.2.2`). Dans `app/.env`, `EXPO_PUBLIC_SUPABASE_URL` doit alors pointer vers `http://10.0.2.2:54321`.
