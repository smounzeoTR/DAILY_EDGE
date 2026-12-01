# Réponses pour App Store Connect

Ces réponses sont à reporter dans App Store Connect. Elles décrivent l'app telle qu'elle est au lot 11 (V1, avec les abonnements). Elles sont à revoir si une collecte change (paiement, nouveau prestataire, nouvel événement de mesure d'audience).

## 1. Chiffrement (export)

`app.json` déclare `usesNonExemptEncryption: false`, ce qui produit `ITSAppUsesNonExemptEncryption = NO` dans le build. App Store Connect ne pose donc plus la question à chaque build.

Ce que l'app utilise :

- HTTPS (TLS) fourni par iOS pour tous les échanges avec Supabase, Sentry et PostHog ;
- un chiffrement AES standard des données stockées sur le téléphone (session, brouillon, cache hors ligne), avec une clé gardée dans le trousseau iOS. Il sert uniquement à protéger les données de l'utilisateur sur son appareil.

Il n'y a aucun algorithme propriétaire ni de fonction de chiffrement proposée à l'utilisateur. Cela correspond au cas des apps grand public qui n'utilisent qu'un chiffrement standard pour protéger leurs propres données.

**Point à faire confirmer** par la personne qui relit les textes légaux. Le chiffrement AES local est fait par l'app elle-même (bibliothèque `aes-js`), et non par iOS. Il faut confirmer que l'exemption s'applique, aussi pour la déclaration française des moyens de cryptologie (ANSSI). Si ce n'est pas le cas, passer `usesNonExemptEncryption` à `true` et fournir les documents demandés par Apple.

## 2. Étiquettes de confidentialité (« Confidentialité de l'app »)

**Pistage (tracking)** : non. Aucune donnée n'est utilisée pour du pistage ni partagée avec des courtiers en données, et il n'y a ni publicité ni IDFA.

| Type de donnée Apple                                             | Ce que c'est dans Daily Edge                                         | Finalités à cocher                                                                              | Liée à l'identité | Pistage |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------- | ------- |
| Coordonnées > Adresse e-mail                                     | connexion par code                                                   | Fonctionnalités de l'app                                                                        | Oui               | Non     |
| Santé et forme > Santé                                           | humeur et énergie du check-in (avec consentement)                    | Fonctionnalités de l'app ; Personnalisation du produit                                          | Oui               | Non     |
| Contenu utilisateur > Autre contenu                              | objectif, notes, réflexions, messages au coach                       | Fonctionnalités de l'app ; Personnalisation du produit (coach et IA premium, avec consentement) | Oui               | Non     |
| Contenu utilisateur > Service client                             | retours « Donner mon avis »                                          | Autres finalités (amélioration du service)                                                      | Oui               | Non     |
| Achats > Historique des achats                                   | abonnement en cours, lu par RevenueCat (aucune donnée de carte)      | Fonctionnalités de l'app                                                                        | Oui               | Non     |
| Identifiants > Identifiant utilisateur                           | identifiant du compte                                                | Fonctionnalités de l'app                                                                        | Oui               | Non     |
| Utilisation > Interactions avec le produit                       | événements anonymes (app ouverte, exercice fait…), avec consentement | Analyses                                                                                        | Non               | Non     |
| Diagnostics > Données de plantage ; Autres données de diagnostic | erreurs (Sentry), sans identifiant ni texte saisi                    | Fonctionnalités de l'app                                                                        | Non               | Non     |

À ne pas déclarer : localisation, contacts, photos, historique de navigation, données financières (le paiement passe par Apple), données sensibles au sens d'Apple autres que la santé.

Ces réponses sont reprises dans le manifeste de confidentialité de l'app (`ios.privacyManifests` dans `app/app.json`, fichier `PrivacyInfo.xcprivacy` produit par `expo prebuild`), avec les raisons d'usage des API sensibles (UserDefaults `CA92.1`, horodatage des fichiers `0A2A.1`, `3B52.1`, `C617.1`, espace disque `E174.1`, `85F4.1`, temps depuis le démarrage `35F9.1`). Les bibliothèques (Sentry, RevenueCat, Expo) apportent leurs propres manifestes, fusionnés au build. Toute nouvelle collecte se déclare aux deux endroits.

Remarques :

- Une collecte facultative soumise à consentement (mesure d'audience, humeur et énergie) doit quand même être déclarée.
- Classer l'humeur et l'énergie en « Santé » est le choix prudent. C'est aussi ainsi que la politique de confidentialité les présente (données pouvant révéler l'état de santé).
- Les traitements par le fournisseur d'IA font partie de « Personnalisation du produit » : c'est un prestataire qui agit pour Daily Edge, pas un tiers qui réutilise les données.

## 3. Autres champs de la fiche

- URL de la politique de confidentialité : `https://dailyedge.fr/confidentialite`.
- Classification par âge : 18+. Répondre « aucun » à tous les contenus sensibles, puis choisir « 18+ » comme âge minimum (« Override to higher age rating ») : l'app est réservée aux adultes par ses CGU, avec une case obligatoire à l'inscription.
- Catégorie principale : Productivité (évite toute ambiguïté « santé », cohérent avec « pas un service de soin » dans les CGU). Catégorie secondaire : Style de vie.
- URL d'assistance : `https://dailyedge.fr` (contact en pied de page) ; URL marketing : `https://dailyedge.fr`.
- Copyright : `2026 Trasenel`.
- Suppression du compte : dans l'app (Réglages > Supprimer mon compte), exigence d'Apple respectée.
- Informations pour la vérification d'Apple : voir § 4.
- Testeurs internes TestFlight : jusqu'à 100 membres de l'équipe App Store Connect, sans vérification d'Apple. Les testeurs externes passent par une vérification bêta.

## 4. Compte de démonstration pour la vérification

Un seul compte se connecte par mot de passe : l'adresse `REVIEW_ACCOUNT_EMAIL`. Toutes les autres adresses reçoivent un code par e-mail. Le compte est déjà configuré, avec 11 jours d'historique, un objectif, des habitudes, des check-ins et un bilan de la semaine. Le serveur lui accorde Premium (`profiles.review_access`), sans période d'essai.

Préparation, à refaire avant chaque soumission pour avoir des dates récentes :

1. Renseigner `REVIEW_ACCOUNT_EMAIL` et `REVIEW_ACCOUNT_PASSWORD` dans `.env.production`. Le mot de passe doit faire au moins 16 caractères. Ces valeurs ne vont jamais dans le dépôt ni dans l'app.
2. Déployer les migrations (`npm run deploy -- db --env production --apply --confirm-production`).
3. Lancer `npm run review:seed -- --env production --confirm-production`. Le script recrée le compte et vérifie qu'aucun autre compte n'a de mot de passe. `deploy check` fait le même contrôle.
4. Dans App Store Connect > App Review Information : cocher « Sign-in required », puis saisir l'adresse, le mot de passe et la note ci-dessous.

La procédure est la même pour la recette (`--env recette`), par exemple pour un build TestFlight externe.

### Note pour le vérificateur (anglais, à coller)

> Daily Edge signs users in with a one-time code sent by e-mail. For your review, the account below signs in with a password instead: enter the e-mail address on the sign-in screen and tap "Get my code"; a password field then appears. The account is already set up with 11 days of history and Premium access, so every screen can be reviewed.
>
> Subscriptions (Standard and Premium, monthly or annual, plus a one-time "Founders" lifetime purchase) are sold through In-App Purchase on the "Choose your plan" screen (Settings > My subscription > Change plan). The demo account already has Premium; the purchase screen can still be opened and the sandbox purchase completed from there. "Restore purchases" is on the same screen.
>
> The app is for adults (18+). It is a personal development coach, not a medical service. Account deletion: Settings > Delete my account.

### Note pour le vérificateur (français)

> Daily Edge connecte ses utilisateurs par un code à usage unique envoyé par e-mail. Pour la vérification, le compte ci-dessous se connecte par mot de passe : saisir l'adresse sur l'écran de connexion, toucher « Recevoir mon code », puis un champ de mot de passe apparaît. Le compte a déjà 11 jours d'historique et l'accès Premium : tous les écrans peuvent être vérifiés.
>
> Les abonnements (Standard et Premium, au mois ou à l'année, et l'achat unique Fondateurs) se prennent par achat intégré sur l'écran « Choisis ta formule » (Réglages > Mon abonnement > Changer de formule). Le compte a déjà Premium ; l'écran d'achat reste accessible et l'achat en bac à sable peut y être fait. « Restaurer mes achats » est sur le même écran.
>
> L'app est réservée aux adultes (18 ans et plus). C'est un coach de développement personnel, pas un service médical. Suppression du compte : Réglages > Supprimer mon compte.

## 5. Fiche de l'App Store

Règle : jamais « gratuit » ni « free » pour l'app, ni dans les mots-clés. Seul l'essai de 14 jours est « offert ».

### Français (langue principale)

- **Nom (30 caractères max.)** : `Daily Edge : coach quotidien`
- **Sous-titre (30 caractères max.)** : `10 min par jour pour avancer`
- **Texte promotionnel (170 caractères max., modifiable sans nouvelle version)** : `Un principe tiré des grands livres, un exercice concret, trois habitudes. Le plan s'ajuste chaque soir à ton énergie et à ton temps. 14 jours de Premium offerts.`
- **Mots-clés (100 caractères max., séparés par des virgules, sans espace)** : `habitudes,développement personnel,motivation,objectifs,productivité,discipline,routine,livres,coach`
- **Description** : reprendre la description complète française de `docs/play-store.md` § 2, en remplaçant la dernière ligne par : « Abonnements renouvelés automatiquement, résiliables à tout moment dans les réglages de ton compte Apple. Conditions : https://dailyedge.fr/cgu et https://dailyedge.fr/cgv ».

### English

- **Name**: `Daily Edge: daily coach`
- **Subtitle**: `10 minutes a day to move on`
- **Promotional text**: `One principle from the great books, one concrete exercise, three habits. Your plan adjusts every night to your energy and time. 14-day Premium trial.`
- **Keywords**: `habits,self improvement,motivation,goals,productivity,discipline,routine,books,coach,growth`
- **Description**: the English description of `docs/play-store.md` § 2, last line replaced by: "Subscriptions renew automatically and can be cancelled at any time in your Apple account settings. Terms: https://dailyedge.fr/en/terms and https://dailyedge.fr/en/terms-of-sale".

Apple exige aussi le lien vers ses conditions d'utilisation standard (EULA) ou vers les nôtres : ajouter « Conditions d'utilisation : https://dailyedge.fr/cgu » à la fin de la description, et renseigner l'URL de la politique de confidentialité (§ 3).

## 6. Captures d'écran

- Tailles exigées : iPhone 6,9 pouces (1320 × 2868 px, iPhone 17 Pro Max), réutilisées par Apple pour les tailles plus petites. Pas d'iPad : `supportsTablet` n'est pas activé.
- Production : `npm run seed:demo`, build Release sur le simulateur iPhone 17 Pro Max, barre d'état à 9 h 41, puis `app/e2e/site-screenshots.yaml` (commandes dans `CLAUDE.md`). Le compte de démonstration local n'apparaît que sur l'appareil : aucune donnée réelle.
- Ordre et légendes (FR / EN) :
  1. Aujourd'hui — « Un principe, un exercice, trois habitudes » / "One principle, one exercise, three habits"
  2. Plan ajusté — « Ton plan s'ajuste chaque soir » / "Your plan adjusts every night"
  3. Habitudes — « De petites habitudes, cochées en un geste » / "Small habits, one tap each"
  4. Coach Edge — « Coach Edge, ton assistant (Premium) » / "Coach Edge, your assistant (Premium)"
  5. Progression — « Ta progression, semaine après semaine » / "Your progress, week after week"
  6. Formules — « 14 jours de Premium offerts » / "14-day Premium trial"
- Ne jamais afficher de prix sur les captures : ils varient selon le pays.

## 7. Abonnements et achat intégré

Groupe d'abonnements : **Daily Edge** (nom affiché : « Daily Edge » / "Daily Edge"). Niveau 1 : Premium ; niveau 2 : Standard. Détails techniques et RevenueCat : `docs/mise-en-ligne.md` § 5 bis.

| Produit               | Nom affiché (FR / EN)                         | Description (FR, 45 caractères max.)       | Description (EN, 45 caractères max.)     |
| --------------------- | --------------------------------------------- | ------------------------------------------ | ---------------------------------------- |
| `de_standard_monthly` | Standard mensuel / Standard monthly           | Le rituel quotidien complet, au mois       | The full daily ritual, monthly           |
| `de_standard_annual`  | Standard annuel / Standard annual             | Le rituel quotidien complet, à l'année     | The full daily ritual, yearly            |
| `de_premium_monthly`  | Premium mensuel / Premium monthly             | Tout Daily Edge, IA et Coach Edge, au mois | All of Daily Edge, AI and Coach, monthly |
| `de_premium_annual`   | Premium annuel / Premium annual               | Tout Daily Edge, IA et Coach Edge, à l'an  | All of Daily Edge, AI and Coach, yearly  |
| `de_premium_lifetime` | Fondateurs, Premium à vie / Founders lifetime | Premium à vie, achat unique                | Premium for life, one-time purchase      |

- Offre d'introduction de `de_premium_annual` : « payée d'avance », 1 an à 79 €, nouveaux abonnés, du 4 au 31 janvier 2027 (dates saisies dans App Store Connect).
- Pour chaque produit : une capture de l'écran d'abonnement (« Review screenshot », 640 × 920 px au moins) et la note « Purchased on the "Choose your plan" screen ».
- Les produits doivent être soumis **avec** la première version de l'app (case « In-App Purchases and Subscriptions » de la page de version).
- Mentions affichées par l'app sous le bouton d'achat (`subscription.terms`) : prix et durée, renouvellement automatique sauf résiliation au moins 24 h avant la fin de la période, gestion dans les réglages du compte, liens vers les CGU, les CGV et la politique de confidentialité. Exigence de la règle 3.1.2 d'Apple.
