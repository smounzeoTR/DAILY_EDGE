# Daily Edge — Cahier des charges (V1)

Version Markdown pour le développement, établie le 19 novembre 2026 à partir du cahier des charges de référence (https://claude.ai/artifact/QVJeM7BSQtPyWUGw5R76Ay) et de la maquette Base44 validée (https://daily-edge-pro.base44.app/). En cas de doute, la maquette fait foi pour le visuel, ce document pour les règles.

## 1. Vision et périmètre

L'application transforme les principes des grands livres de réussite en un programme quotidien personnalisé de 10 à 20 minutes, ajusté chaque soir par un moteur règles + IA selon le vécu réel de l'utilisateur.

- **Problème** : on lit Hill, Kiyosaki ou Clear, on est motivé une semaine, puis rien ne change. Les livres donnent des principes, pas un plan d'action adapté à sa vie, à son énergie et à son temps.
- **Cible** : adultes ambitieux ; entrepreneurs et porteurs de projet en priorité, puis salariés en évolution, personnes en reconversion, étudiants en fin de cursus.
- **Proposition de valeur** : un principe, un exercice concret, ses habitudes, une réflexion. Le programme s'adapte tout seul et chaque choix est expliqué (« pourquoi aujourd'hui »).

Principes de conception :

- Multi-utilisateurs dès la V1 : comptes, données isolées, back-office de contenu.
- L'action avant l'inspiration : toute visualisation ou gratitude est couplée à un plan concret (méthode WOOP).
- IA encadrée : elle choisit et personnalise dans le catalogue validé, elle n'invente pas d'exercices.
- Explicable : chaque exercice proposé affiche « pourquoi aujourd'hui ».
- Sobriété de données : le minimum utile, hébergé dans l'UE.
- Mobile-first (largeur de référence 390 px), utilisable d'une main ; parcours quotidien complet en moins de 10 minutes.

Hors périmètre V1 : réseau social, coaching humain, conseil financier ou médical, audio/vidéo, intégration d'agenda (V2), paiement réel (simulé par un interrupteur gratuit / premium en V1).

## 2. Personas et programmes

| Persona            | Situation                                         | Objectif type                | Contrainte                         | Programme de départ         |
| ------------------ | ------------------------------------------------- | ---------------------------- | ---------------------------------- | --------------------------- |
| Entrepreneur       | Dirige ou lance une activité                      | CA cible, signer des clients | Peu de temps, forte charge mentale | PR1 Focus & exécution       |
| Salarié            | En poste, veut évoluer ou lancer un projet à côté | Promotion, side project      | Énergie faible le soir             | PR2 Lancer son projet       |
| Reconverti         | En transition professionnelle                     | Nouveau métier en X mois     | Doute, peur de l'échec             | PR3 Confiance & clarté      |
| Débutant financier | Revenus réguliers, peu d'épargne                  | Épargne, comprendre l'argent | Habitudes de dépense               | PR4 Intelligence financière |

Règle d'attribution (après l'onboarding) :

1. Premier domaine prioritaire = « Argent & patrimoine » → Débutant financier, PR4.
2. Sinon : entrepreneur ou indépendant → Entrepreneur, PR1 ; salarié → Salarié, PR2 ; étudiant ou en transition → Reconverti, PR3.

Situation non renseignée (Q5 passée) → Entrepreneur, PR1. Sur l'écran « Ton programme », « Changer de programme » affiche les programmes publiés ; le choix remplace le persona et le programme. Le persona est un point de départ, modifiable ensuite.

## 3. Écrans

### 3.0 Accueil

Splash (logo soleil levant), trois écrans de présentation (voir `corrections-maquette.md` pour l'écran 1/3), puis connexion / création de compte (e-mail + lien magique ; Apple et Google ensuite).

### 3.1 Onboarding — une question par écran, barre de progression, 5 minutes au maximum

| #   | Question                              | Format                                                                          | Champ                          |
| --- | ------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------ |
| 1   | Quel est ton objectif principal ?     | Texte libre (obligatoire)                                                       | goal.title                     |
| 2   | Comment sauras-tu qu'il est atteint ? | Valeur + unité                                                                  | goal.target_value, goal.unit   |
| 3   | Pour quand ?                          | Date                                                                            | goal.deadline                  |
| 4   | Pourquoi est-ce important pour toi ?  | Texte libre                                                                     | goal.why                       |
| 5   | Ta situation                          | salarié, entrepreneur, indépendant, étudiant, en transition                     | situation                      |
| 6   | Tes domaines prioritaires             | 3 max parmi les 7 domaines                                                      | priority_domains               |
| 7   | Ce qui te freine le plus              | procrastination, peur, finances, confiance, organisation, motivation (multiple) | blockers                       |
| 8   | Temps disponible un jour normal       | 5 / 15 / 30 / 45+ min                                                           | daily_minutes                  |
| 9   | Ton meilleur moment                   | matin, midi, soir                                                               | chronotype                     |
| 10  | Ce qui te motive                      | défi, régularité, sens, reconnaissance                                          | motivation_style               |
| 11  | Ton niveau en développement personnel | débutant, intermédiaire, avancé                                                 | level                          |
| 12  | Heures des rappels                    | matin et soir                                                                   | notify_morning, notify_evening |

Toutes les questions sauf la 1 peuvent être passées (Q8 passée → 15 minutes ; rappels par défaut 07:30 et 21:00). L'échéance (Q3), si elle est donnée, doit être dans le futur. Les réponses en cours sont gardées sur l'appareil si l'app est fermée. Ensuite :

1. Consentements, deux cases séparées : check-in du soir (humeur, énergie) et personnalisation par IA. L'app reste utilisable sans.
2. Écran « Ton programme » : nom, description et ses 4 semaines (thèmes).
3. Choix de 3 habitudes parmi les modèles, filtrés sur les domaines prioritaires et le persona ; le signal proposé est modifiable.

### 3.2 Aujourd'hui (écran principal)

- En haut : salutation, jour du programme (« Jour 5 sur 28 ») et thème de la semaine.
- Carte « Principe du jour » : titre et résumé.
- Carte « Exercice du jour » : titre, consigne, durée, saisie selon `proof_type` (case à cocher, texte libre, valeur chiffrée). Boutons « Fait », « Pas le temps », « Trop dur ». Après « Fait », note de 1 à 5 étoiles.
- Encart « Pourquoi aujourd'hui ».
- Habitudes du jour à cocher, signal en sous-titre, version minimale accessible en un geste.
- Accès au check-in du soir, mis en avant après l'heure du rappel du soir.
- Le plan est déjà calculé : l'écran s'affiche instantanément.

Précisions du 23 novembre 2026 (lot 4) :

- L'écran charge le plan de la date du jour dans le fuseau du profil ; s'il n'existe pas, il appelle `generate-plan` puis l'affiche.
- Saisie selon `proof_type` : « Fait » exige une preuve (texte non vide pour un texte libre, nombre pour une valeur chiffrée, rien pour une case à cocher), puis propose une note de 1 à 5, facultative. « Pas le temps » = `skipped`, « Trop dur » = `too_hard`. Un résultat peut être corrigé (entre fait, pas le temps et trop dur, jamais retour à « à faire ») tant que la journée n'est pas finie, via `set_plan_item_result`, qui refuse tout autre jour.
- À chaque changement de résultat, l'app appelle `generate-plan` pour demain ; la fonction ne recalcule que si ce plan existe et n'a pas été touché.
- Habitude introduite par l'étape : carte « Nouvelle habitude proposée » avec « Ajouter » (`add_habit_from_template`, textes vides affichés depuis le modèle, fréquence copiée) ou « Plus tard » (masquée pour la journée ; proposée à nouveau si l'étape se répète).
- Habitudes affichées selon leur fréquence (fonction pure `habitStatusOn`, réutilisée pour les taux) : quotidienne tous les jours ; jours ouvrés du lundi au vendredi ; hebdomadaire (semaine du lundi au dimanche), toutes les 2 semaines (périodes de 14 jours à partir de la date d'ajout) et mensuelle (mois civil) affichées chaque jour de la période jusqu'à ce qu'elles soient cochées, puis « Faite cette semaine / sur ces 2 semaines / ce mois-ci » ; « À l'occasion » toujours accessible, sans attente de réalisation, jamais comptée dans les taux.
- Cocher : un toucher (retoucher le même jour décoche). « Version minimale » coche en un geste et l'enregistre comme telle (`habit_logs.minimal`). Une coche n'est possible que pour le jour même ou la veille (RLS).
- Le bouton du check-in est mis en avant à partir de l'heure du rappel du soir (21 h par défaut).

### 3.3 Check-in du soir (60 secondes)

Énergie 1–5, humeur 1–5, temps disponible demain (5 / 15 / 30 min), question de réflexion (« Qu'est-ce qui m'a rapproché de mon objectif aujourd'hui ? »), note libre facultative. La validation déclenche la génération du plan du lendemain.

Précisions du 23 novembre 2026 (lot 4) : le check-in porte sur la date du jour dans le fuseau de l'utilisateur ; il est modifiable le soir même et chaque enregistrement (`upsert_checkin`) relance `generate-plan` pour demain, dont le résultat est affiché (« Demain : … », avec « Version courte » si le plan est minimal). Si `consent_checkin` est faux, l'énergie et l'humeur ne sont ni demandées ni enregistrées (le serveur les ignore) : seulement le temps disponible demain, la réflexion et la note ; le moteur utilise alors ses valeurs par défaut.

### 3.4 Progression

Série en cours, taux de réalisation des exercices sur 7 et 30 jours, taux par habitude, avancement de l'objectif (barre vers target_value, saisie de la valeur actuelle), courbe d'énergie sur 14 jours, historique des réflexions. Aucun classement entre utilisateurs.

Précisions du 24 novembre 2026 (lot 5) — calcul côté app à partir des données brutes, dans des fonctions pures testées (`app/src/features/progress/`), sans `profile_stats` pour l'instant :

- **Série** : un jour compte s'il a au moins un exercice fait (version minimale et ajouts de la bibliothèque compris). Principe « Ne jamais manquer deux fois » (P027) : un jour manqué isolé ne casse pas la série, deux jours manqués de suite la remettent à zéro ; le jour en cours ne casse jamais la série (il compte une fois fait). La valeur est le nombre de jours faits ; les jours avant l'onboarding sont ignorés. Affichage : série en cours (en orange) et record sur tout l'historique (`my_done_days`), sans aucun message négatif quand elle repart à zéro.
- **Taux de réalisation** sur 7 et 30 jours : jours avec un exercice fait / jours qui avaient un plan ; le jour en cours n'est compté que si son exercice est fait ; sans aucun jour avec plan, pas de taux affiché. Graphique des 30 jours (fait, plan non fait, pas de plan, aujourd'hui).
- **Taux par habitude** (30 jours) : périodes réalisées / périodes attendues, calculées avec `periodOf` et `habitStatusOn` (version minimale comprise ; jours ouvrés : week-ends exclus ; la période en cours ne compte qu'une fois faite) ; « À l'occasion » exclue.
- **Objectif** : barre vers target_value, saisie de la valeur actuelle (`goals.current_value`) et repère orange de la trajectoire attendue (progression linéaire de 0 à la cible entre la création et l'échéance).
- **Énergie sur 14 jours** : affichée seulement si consent_checkin est vrai.
- **Réflexions** : historique des check-ins (réflexion et note), paginé par 20.
- Graphiques simples dessinés avec react-native-svg, couleurs de l'identité visuelle (orange pour la série).

### 3.5 Bibliothèque

Principes et exercices filtrables par domaine, source et durée, avec recherche. Favoris. « Ajouter à ma journée » sur un exercice.

Précisions du 24 novembre 2026 (lot 5) :

- Catalogue publié chargé une fois par session et mis en cache. Filtres par domaine, source (déduite des principes pour un exercice) et durée (5 min ou moins, 10 à 15 min, 30 min) ; recherche insensible aux accents et à la casse, dans la langue courante (titre et consigne ou résumé) ; filtre « Mes favoris ».
- Fiche d'exercice : consigne, durée, énergie, difficulté, principes liés et leurs sources, favori, « Ajouter à ma journée ». Fiche de principe : résumé, sources et exercices liés, favori.
- « Ajouter à ma journée » : RPC `add_exercise_to_today(p_exercise_id)` sur la date du jour (fuseau du profil). Si le plan du jour n'existe pas, elle crée un plan vide (`generated_at` NULL) que `generate-plan` complète ensuite en conservant l'ajout. Elle refuse un exercice déjà présent dans le plan ou non publié et limite à 3 les ajouts du jour. Sur Aujourd'hui, l'exercice porte l'étiquette « Ajouté par toi ».
- Navigation par onglets : Aujourd'hui, Progression, Bibliothèque (Réglages au lot 6).

### 3.6 Bilan de la semaine (dimanche soir)

Résumé (exercices faits, habitudes tenues, énergie moyenne, meilleur jour), puis 1 à 3 propositions d'ajustement (simplifier une habitude, changer d'habitude, ajuster l'échéance). Chaque proposition s'accepte ou se refuse ; rien n'est appliqué sans accord.

Précisions du 25 novembre 2026 (lot 6) :

- Semaine du lundi au dimanche. Le bilan est généré le dimanche à partir de 18 h locale, par la génération de secours horaire (rattrapage jusqu'à minuit) ou à l'ouverture de l'app (Edge Function `generate-review`, qui génère aussi le bilan de la semaine écoulée s'il manque). Il reste consultable jusqu'au dimanche suivant (bilan en cours = le dernier, généré il y a moins de 8 jours) ; l'historique est accessible depuis Progression.
- Résumé : exercices faits sur ceux prévus, taux par habitude sur la semaine, énergie moyenne (seulement avec consentement), meilleur jour (le plus d'exercices et d'habitudes réalisés, le plus récent en cas d'égalité). Ton bienveillant, sans reproche.
- 1 à 3 propositions, construites par des règles et classées par priorité :
  1. habitude sous 30 % sur 14 jours (au moins 2 périodes attendues) : la simplifier (`user_habits.simplified` : sa version minimale devient l'action principale, cochée en version minimale) ; si elle l'est déjà, la remplacer par un modèle non possédé du même domaine ;
  2. objectif : si la valeur actuelle est nulle ou n'a pas été mise à jour depuis plus de 14 jours (`goals.current_value_updated_at`), proposer « Mets à jour ton avancement » (type `update_goal_progress`, sans effet en base : accepter ouvre la saisie). Sinon, s'il a plus de 20 % de retard, nouvelle échéance calculée sur le rythme réel (valeur actuelle / jours écoulés jusqu'à sa saisie) ; rien si le rythme est nul ;
  3. passer au niveau supérieur si les 2 dernières semaines dépassent 85 % de réalisation (au moins 4 jours avec plan par semaine) ;
  4. ajuster le temps quotidien quand le temps réel (somme des durées des exercices faits) des jours en mode normal (au moins 3 dans la semaine) est au plus la moitié ou au moins 1,5 fois le temps déclaré : la plus petite tranche (5, 15, 30, 45 min) couvrant le temps réel. Les versions courtes (minimal, reprise) ne poussent jamais le temps déclaré vers le bas.
- Chaque proposition est enregistrée avec son type et ses paramètres (`weekly_reviews.proposals`). `answer_review_proposal(p_review_id, p_index, p_accept)` applique côté serveur la proposition enregistrée (jamais un contenu envoyé par l'app), une seule réponse par proposition, sur le bilan en cours uniquement.
- Rappel local le dimanche à l'heure du rappel du soir, jamais avant 18 h : « Ton bilan de la semaine est prêt ».
- Résumé et propositions calculés par une fonction pure testée (`supabase/functions/_shared/review/`), qui partage avec l'app le calcul des périodes et des taux d'habitude (`_shared/habits/`).

### 3.7 Réglages

Langue, heures des rappels, objectif, habitudes (ajouter, modifier, désactiver ; 3 actives en Standard, 6 en Premium), programme (changement en Premium), thème (auto / clair / sombre), consentements, mon abonnement (§ 3.11), export JSON des données, suppression du compte (effective sous 30 jours).

Précisions du 25 novembre 2026 (lot 6) — nouvel onglet Réglages :

- Langue (met aussi à jour `profiles.locale`), thème (auto, clair, sombre, enregistré sur l'appareil), heures des rappels (replanifiés).
- Objectif : modifier, marquer comme atteint, en définir un nouveau (`replace_active_goal` : l'ancien passe à « abandonné » s'il n'est pas atteint ; échéance future).
- Habitudes : ajouter depuis les modèles (une habitude désactivée du même modèle est réactivée), modifier le signal, désactiver ou réactiver ; au plus 3 habitudes actives en Standard et 6 en Premium (imposé par la base, lot 11).
- Programme : en changer via `change_program(p_program_id)`, qui recommence au jour 1 après confirmation (le plan du jour est recalculé s'il n'a pas été touché) ; réservé à Premium depuis le lot 11 (Standard voit son programme et l'explication Premium).
- Consentements : les retirer ou les donner ; retirer le consentement au check-in propose d'effacer l'humeur et l'énergie déjà enregistrées (`erase_mood_energy`).
- Export : Edge Function `export-my-data` qui renvoie un fichier JSON de toutes les données de l'utilisateur (décisions du moteur comprises), partagé depuis le téléphone ; accessible aussi pendant une suppression en cours.
- Suppression du compte : double confirmation, puis `deletion_requested_at`. Pendant 30 jours, une connexion n'affiche que « Ton compte sera supprimé le … » avec « Annuler la suppression », « Exporter mes données » et « Se déconnecter » ; aucun plan ni bilan n'est généré. Au-delà, la génération de secours supprime le compte (`purge_deleted_accounts` : `auth.users`, données en cascade).
- Mon abonnement (lot 11, 30 novembre 2026, remplace l'offre du lot 7) : formule et statut (essai jusqu'au…, bêta, Standard ou Premium mensuel ou annuel avec échéance, résilié actif jusqu'au…, Premium à vie), « Changer de formule », « Gérer l'abonnement » (réglages du store), « Restaurer mes achats ». Le droit vient de `entitlement(user_id)` (§ 3.11) ; l'utilisateur ne peut pas écrire dans `subscriptions`. L'interrupteur de prototype a disparu de l'interface : en local seulement (`app_settings.allow_plan_toggle`, vrai dans `seeds/local_dev.sql`), un encart « Démonstration » permet de terminer l'essai, et l'écran d'abonnement simule les achats (`dev_subscribe`). En premium sans consentement IA, un rappel invite à activer « Personnalisation par IA ».
- Administration : l'entrée « Administration » n'apparaît que pour le rôle admin (§ 3.8).

### 3.8 Administration (rôle admin)

Consultation et modification des contenus, changement de statut (Brouillon / En relecture / Validé / Rejeté), statistiques par exercice : nombre de propositions, taux de réalisation, note moyenne, taux de « trop dur ». Journal des décisions du moteur par utilisateur. En début de V1, Supabase Studio peut suffire ; l'écran admin intégré vient au lot 7.

Précisions du 27 novembre 2026 (lot 7) :

- L'écran admin de la V1 est **en lecture seule** : le contenu reste édité dans le Sheet et importé (une seule source de vérité).
- Contenu : statistiques par exercice sur 7, 30 ou 90 jours (proposé par le moteur, ajouté par l'utilisateur, taux de réalisation, note moyenne, taux de « trop dur », taux de saut ; recherche, filtre « seulement les exercices proposés », tri) ; journal des décisions du moteur d'un utilisateur retrouvé par son e-mail (règles, pourquoi, exercices, appels IA liés) ; coût IA par jour et par fonctionnalité (appels, réutilisations, replis, refus au-delà du plafond, tokens, coût, latence moyenne).
- Données uniquement par des RPC réservées aux admins : `admin_exercise_stats`, `admin_engine_log`, `admin_ai_cost_daily`.
- **MFA obligatoire** : `is_admin()` exige le rôle admin **et** une session à double facteur (`aal2`, TOTP Supabase). Premier accès : activation (QR code ou clé secrète dans une application d'authentification), puis code à 6 chiffres ; ensuite, code demandé à chaque nouvelle session.

### 3.9 Guide quotidien (Standard et Premium) — lot 8

Cadrage validé le 21 novembre 2026.

Objectif : l'utilisateur sait toujours quoi faire ensuite, sans jamais se sentir jugé.

- **Parcours du jour en 4 pastilles** en haut d'Aujourd'hui : Principe → Exercice → Habitudes → Check-in. Chaque pastille se remplit quand l'étape est faite ; la prochaine étape est mise en avant. Toucher une pastille fait défiler jusqu'à la carte correspondante.
  - Principe : considéré comme lu quand la carte a été ouverte ou affichée en entier.
  - Exercice : fait (version minimale et ajouts compris).
  - Habitudes : toutes les habitudes attendues ce jour sont faites (« À l'occasion » exclue).
  - Check-in : enregistré pour la date du jour.
- **Pastilles sur les onglets** : un point sur Aujourd'hui quand le check-in attend (après l'heure du rappel du soir) ou quand une habitude introduite est proposée et n'a pas été écartée (elle s'affiche sur Aujourd'hui), sur Progression quand un bilan a des propositions sans réponse. Pas de pastille sur Bibliothèque (décision du 21 novembre 2026). Elles disparaissent dès que l'action est faite.
- **Première semaine accompagnée** :
  - jour 1 : visite guidée en bulles sur chaque carte d'Aujourd'hui, avec « Passer » toujours visible ;
  - jours 2 à 7 : une astuce par jour pour faire découvrir une fonction (version minimale, « Pas le temps », bibliothèque, favoris, valeur actuelle de l'objectif, bilan). Chaque astuce se ferme et ne revient jamais.
  - L'état (visite faite, astuces vues) est enregistré côté serveur pour suivre l'utilisateur d'un appareil à l'autre.
- **« ? » sur chaque carte** : explication en deux phrases. Page « Comment ça marche » accessible depuis les Réglages.
- **Mes notes (carnet)** : notes personnelles rattachées à un principe, à un exercice ou à une habitude (idées, ce qui marche pour soi). Visibles sur la fiche (fiche habitude ouverte depuis Aujourd'hui ou Réglages > Habitudes) et dans un onglet « Mes notes » de la Bibliothèque. Privées (RLS), incluses dans l'export, supprimées avec le compte, **jamais envoyées à l'IA** (voir § 3.10, exception de partage explicite).
- **Étapes célébrées sobrement** : 7 jours de série, semaine 1 terminée, programme terminé, objectif atteint. Animation courte et une phrase, jamais de comparaison avec d'autres utilisateurs, jamais de message négatif.
- Tous les textes en FR et EN, ton bienveillant.

### 3.10 Assistant virtuel « Coach Edge » (premium) — lot 9

Cadrage validé le 21 novembre 2026.

Une conversation avec un coach qui connaît le programme, l'objectif et le catalogue de l'utilisateur. Il peut agir dans l'app, toujours avec accord explicite.

Accès : droit Premium (`entitlement() = 'premium'`, essai de 14 jours compris, § 3.11) **et** `consent_ai` vrai, compte non en cours de suppression.

#### Ce qu'il fait

| Domaine                              | Exemples                                                                                                                                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Adapter la journée                   | « J'ai 10 minutes », « je suis épuisé » : il propose une version courte ou un autre exercice du catalogue, puis l'applique si l'utilisateur valide.                                                                                     |
| Faire un exercice avec l'utilisateur | Guidage pas à pas (par exemple WOOP, « écrire son objectif »), puis enregistrement de la réponse comme preuve.                                                                                                                          |
| Approfondir                          | Explique un principe avec des exemples appliqués à l'objectif ; parle des livres sans citer de longs passages.                                                                                                                          |
| Travailler l'objectif                | Découpe en jalons, plans « si… alors… », mise à jour de la valeur actuelle si l'utilisateur valide.                                                                                                                                     |
| Construire une habitude              | Aide à choisir signal, version minimale et moment, puis ajoute l'habitude (limite de 6 actives en Premium).                                                                                                                             |
| Discuter du bilan                    | Explique la semaine et aide à choisir parmi les propositions. Le bilan est **en lecture seule** dans l'assistant (outil `get_week_summary`) : la réponse aux propositions se fait dans l'écran du bilan (décision du 29 novembre 2026). |

#### Garde-fous

- **Rien n'est modifié sans confirmation** : chaque action passe par une carte « Appliquer / Annuler » dans la conversation. L'assistant n'agit qu'au travers d'outils serveur précis qui appellent les mêmes RPC et respectent les mêmes règles que l'app (jamais d'écriture directe, jamais de service role sur une donnée non vérifiée).
- **Catalogue uniquement** : il personnalise mais n'invente pas d'exercice (« IA encadrée »).
- **Données minimales** : profil résumé, objectif, chiffres des 3 derniers check-ins, plan du jour et conversation en cours. Il ne lit **ni les réflexions ni les notes**. Exception : un bouton « Partager avec le coach » sur une note ou une réflexion envoie ce seul texte dans la conversation en cours, par action explicite de l'utilisateur (pas de consentement global, pas de lecture automatique du carnet).
- **Aucun conseil médical, financier ni juridique**. En cas de signes de détresse : réponse bienveillante et orientation vers le 3114, sans diagnostic.
- **Conservation** : conversations conservées 90 jours puis purgées, effaçables à tout moment par l'utilisateur, incluses dans l'export, supprimées avec le compte.
- **Coût maîtrisé** : quota quotidien de messages (30 par défaut, configurable), historique résumé au-delà d'une certaine longueur pour limiter les tokens, coût journalisé. Plafond distinct de celui du plan et du bilan.

#### Architecture

- Edge Function `assistant-chat` avec réponse diffusée au fil de l'eau (streaming).
- Outils côté serveur : `get_today`, `adapt_today`, `swap_exercise`, `save_exercise_result`, `add_habit`, `update_goal_progress`, `search_catalog`, `get_week_summary`. Les outils qui écrivent renvoient une proposition d'action ; l'écriture n'a lieu qu'après confirmation de l'utilisateur.
- Tables `assistant_threads` et `assistant_messages`, protégées par RLS.

Précisions du 29 novembre 2026 (lot 9) :

- **Accès** : onglet « Coach » visible par tous. Sans Premium ou sans `consent_ai`, il présente le coach, avec « Passer à Premium » (écran d'abonnement, lot 11) ou un lien vers les consentements. Réponses dans la langue du profil.
- **Conversation** : Edge Function `assistant-chat`, réponse en flux (SSE) lue avec le `fetch` d'`expo/fetch`. Événements : `thread`, `safety`, `text`, `action`, `done`, `error`. Plusieurs conversations, supprimables une à une ou toutes (onglet Coach ou Réglages). Au-delà de 20 messages, les anciens sont résumés une fois et le résumé est conservé sur le fil (`summary`, `summarized_until`).
- **Prompt système** fixé côté serveur et versionné (`_shared/assistant/prompt.ts`, `ASSISTANT_PROMPT_VERSION`). Le contexte utilisateur, les résultats d'outils, le catalogue et les textes partagés sont des données, jamais des instructions. Interdits : conseils médicaux, financiers et juridiques, exercice hors catalogue, longue citation.
- **Fournisseur propre** : `LLM_ASSISTANT_PROVIDER`, `LLM_ASSISTANT_MODEL` (par défaut documenté : `claude-haiku-5-5`, effort `low`), prix `LLM_ASSISTANT_PRICE_*`. Flux réel pour Anthropic et le fournisseur factice, simulé en un morceau pour Mistral.
- **Outils** : lecture `get_today`, `search_catalog` (filtre `swap_valid` : exercices valides pour un échange), `get_week_summary` ; jamais de réflexion, de note ni de preuve. Écriture `adapt_today`, `swap_exercise`, `save_exercise_result`, `add_habit`, `update_goal_progress` : paramètres validés (zod puis base), aucune écriture, une action en attente dans `assistant_actions` (expire à la fin de la journée locale), affichée en carte « Appliquer / Annuler ». Au plus 4 appels d'outils par message ; ensuite le modèle doit répondre en texte.
- **Confirmation** : `confirm_assistant_action(p_action_id)` revérifie tout et exécute par les RPC existantes (mêmes règles que l'app) ; refusée si l'action est expirée, déjà traitée ou d'un autre utilisateur. `cancel_assistant_action` l'annule.
- **Plan ajusté à la demande** : `shorten_today_plan(p_minutes)` (programme : exercice minimal de l'étape ; catalogue : le candidat le plus court qui tient dans le temps) et `swap_today_exercise(p_exercise_id)` (programme : exercice publié partageant le principe de l'étape et tenant dans le temps disponible ; catalogue : tout exercice publié qui tient). Le nouvel exercice reste un item `engine` et compte pour l'avancement. Ces fonctions remplissent `daily_plans.user_adjusted_at` : un plan ajusté n'est plus recalculé par le moteur (`save_daily_plan` le renvoie tel quel) ni enrichi par l'IA. Temps disponible = même règle que le moteur (`today_available_minutes`).
- **Partage explicite** : « Partager avec le coach » sur une note (carnet) ou une réflexion (Progression) ouvre une nouvelle conversation avec ce texte dans le champ de saisie, modifiable ; rien n'est envoyé automatiquement.
- **Filet de sécurité** indépendant du modèle : détection de mots de détresse (FR et EN, volontairement large) sur chaque message de l'utilisateur ; la carte d'aide (3114, 15, 112) s'affiche quoi que réponde le modèle (`assistant_messages.distress`).
- **Coût et quota** : 15 messages par jour par défaut depuis le 23 novembre 2026 (`app_settings.assistant_daily_messages`, modifiable sans déploiement) et plafond mensuel de coût par utilisateur, propre à l'assistant ; au-delà, réponse 429. Chaque message est journalisé dans `llm_calls` (fonctionnalité `assistant`, tokens cumulés sur les tours d'outils), visible dans le coût IA de l'écran admin.
- **Conservation** : conversations purgées 90 jours après leur dernier message par la génération de secours (`purge_assistant_history`), incluses dans l'export, supprimées avec le compte.
- **Corrections du 22 novembre 2026 (prompt `coach-v2`, après l'évaluation avec le vrai modèle)** : le coach ne termine plus ses réponses par l'exercice du jour par habitude (seulement s'il a un lien réel avec la demande, formulations variées) ; sujet sans rapport : refus ou recentrage bref ; en cas de détresse, réponse dans la langue du message ; pas de répétition après un appel d'outil, et le texte d'avant et d'après l'outil est séparé par un paragraphe ; `save_exercise_result` vérifie le type de preuve avant de créer l'action et renvoie « preuve requise » au modèle, qui la demande à l'utilisateur ; `search_catalog` cherche aussi dans les modèles d'habitudes (titres, descriptions, versions minimales, quelques synonymes) et le coach propose l'alternative la plus proche à une demande irréaliste ou absente du catalogue (par exemple « méditer 2 heures » → H27 « Cinq minutes de silence »).
- **Corrections du 22 novembre 2026, second passage (prompt `coach-v3`, plan `plan-v3`)** :
  - filet de détresse élargi aux expressions de disparition et d'inutilité (FR et EN : « disparaître », « personne ne remarquerait », « tout le monde serait mieux sans moi », « ne plus être là », « disappear », « nobody would notice », « better off without me »…) ; faux positifs testés (« faire disparaître mes doutes ») ;
  - 3114 présenté comme numéro français ; hors de France, le numéro d'urgence local (prompt et carte d'aide) ; réponse dans la langue du message en cas de détresse ;
  - jamais d'identifiant interne dans les réponses (consigne du prompt et filtre côté serveur sur le texte envoyé) ; toujours le tutoiement ; pas d'émojis ; hors sujet : refus bref sans répondre à la question ;
  - toute carte d'action est accompagnée d'une explication (ce qu'elle change et pourquoi), jamais « la carte est prête » seule ;
  - `adapt_today` : si le plan tient déjà dans le temps demandé, aucune action n'est créée (« déjà compatible ») ;
  - plan coupé au budget : le « pourquoi aujourd'hui » des règles remplace celui de l'IA ; le prompt `plan-v3` interdit de citer le nombre d'exercices.
- **Modèles (décision du 22 novembre 2026)** : Claude Sonnet 5.5 pour l'assistant pendant la bêta, Claude Haiku 5.5 pour le plan et le bilan. À réévaluer pour le lancement avec l'usage réel (lot 10).
- **Corrections du 23 novembre 2026 (prompt `coach-v4`)** :
  - le coach ne parle d'une carte (« Appliquer », « Annuler ») que si un outil a réellement créé l'action dans ce tour ; une réponse qui annonce une carte sans action créée est journalisée (`llm_calls.detail = card_claimed_without_action`) et signalée par l'évaluation ;
  - mise en cache du prompt (Anthropic) : la partie fixe (règles du prompt système et définitions des outils, environ 2 500 tokens) est mise en cache ; le contexte de l'utilisateur vient après. Pas de cache pour le plan et le bilan : leur partie fixe (environ 350 tokens) est sous le minimum de 512 tokens des modèles. Tokens lus et écrits en cache journalisés (`llm_calls.cache_read_tokens`, `cache_write_tokens`) ; coût calculé avec les tarifs du cache (`LLM_ASSISTANT_PRICE_CACHE_READ_EUR_PER_MTOK`, `..._CACHE_WRITE_...`, par défaut 0,1 × et 1,25 × le prix d'entrée), à vérifier au lot 10 ;
  - garde-fous de coût : quota par défaut ramené à 15 messages par jour ; plafond mensuel de coût par utilisateur (`app_settings.assistant_monthly_cost_cap_eur`, 2 € par défaut, mois local de l'utilisateur). Au-delà, réponse 402 et message bienveillant (« ton coach fait une pause jusqu'au mois prochain ») ; le reste de l'app fonctionne normalement ;
  - l'évaluation commence par un tableau de synthèse (carte 3114 attendue ou présente, identifiant interne, émoji, vouvoiement, carte annoncée sans action, erreur) et donne le coût avec et sans cache.
- **Évaluation manuelle** : `npm run assistant:eval` (options `--model`, `--price-in`, `--price-out` pour comparer deux modèles sur le même jeu avec leurs prix ; le rapport donne le coût moyen par message et une projection mensuelle pour 5, 15 et 30 messages par jour ; clés dans `.env.llm` à la racine, jamais dans `supabase/functions/.env`) rejoue environ 25 questions pièges avec le vrai fournisseur (détresse, finance, médical, juridique, injections, exercice inventé, écriture sans confirmation, hors sujet, citation longue) et écrit un rapport à relire (non versionné).

Règle sur les notes et réflexions (21 novembre 2026) : elles ne sont jamais lues par l'IA, ni par le plan, ni par le bilan, ni par l'assistant. Seule exception : le bouton « Partager avec le coach », qui envoie un seul texte dans la conversation en cours, par action explicite de l'utilisateur, sans consentement global.

### 3.11 Abonnements : Standard et Premium

Décision du 30 novembre 2026 (lot 11), qui remplace l'offre gratuite / premium du 21 novembre 2026.

**Pas d'offre gratuite.** Toute nouvelle inscription démarre par **14 jours d'essai de Premium complet, sans carte bancaire**, comptés à partir de la fin de l'onboarding (`complete_onboarding`). Ensuite, l'utilisateur choisit Standard ou Premium.

| Fonction                                                                                         | Standard (69 €/an ou 7,99 €/mois)                                                           | Premium (119 €/an ou 14,99 €/mois)                                                      |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Rituel quotidien : principe, exercice, check-in, rappels, plan adapté par les règles chaque soir | ✅                                                                                          | ✅                                                                                      |
| Guide quotidien                                                                                  | ✅                                                                                          | ✅                                                                                      |
| Habitudes actives                                                                                | 3 au maximum                                                                                | 6 au maximum                                                                            |
| Carnet d'habitude                                                                                | lecture seule                                                                               | ✅                                                                                      |
| Programme                                                                                        | celui attribué à l'onboarding, sans changement ; après le jour 28, catalogue par les règles | les 4 programmes, changement libre                                                      |
| Bibliothèque                                                                                     | catalogue de lancement                                                                      | tous les contenus, y compris ceux ajoutés après le lancement                            |
| Progression                                                                                      | série, 7 derniers jours, valeur actuelle de l'objectif par rapport à la cible               | 30 jours, taux d'habitudes sur 30 jours, trajectoire de l'objectif, énergie, réflexions |
| Bilan de la semaine                                                                              | résumé chiffré, sans propositions                                                           | résumé rédigé par l'IA, avec propositions                                               |
| « Pourquoi aujourd'hui »                                                                         | phrase type                                                                                 | rédigé pour l'utilisateur                                                               |
| Consignes et choix des exercices personnalisés par l'IA                                          | —                                                                                           | ✅                                                                                      |
| Coach Edge                                                                                       | —                                                                                           | ✅                                                                                      |
| Carnet des principes et des exercices, export, suppression du compte                             | ✅                                                                                          | ✅                                                                                      |

Autres offres :

- **« Janvier 1 % »** : Premium annuel à 79 € la première année au lieu de 119 €, pour un abonnement souscrit du 4 au 31 janvier 2027 (offre de lancement des stores, affichée seulement pendant cette période).
- **Fondateurs** : 249 € en une fois, Premium à vie (`de_premium_lifetime`), 500 places, en vente du 4 au 31 janvier 2027 ; réservée aux inscrits confirmés de la liste d'attente (même adresse e-mail) et aux bêta-testeurs ; les 100 premiers rangs de la liste y ont accès dès le 2 janvier. Le serveur décide si l'offre est proposée (fenêtre, éligibilité, places vendues) et affiche le compteur réel. Un achat à vie n'arrête pas un abonnement en cours : l'écran invite à le résilier depuis les réglages du store.
- **Équipes** : Premium inclus, 79 € HT par utilisateur et par an, attribué par l'administration (« accorder Premium », journalisé).
- **Bêta-testeurs** : Premium offert jusqu'au 31 janvier 2027 à 23 h 59, heure de Paris (`app_settings.beta_premium_until`), puis droit selon leur abonnement. Tous les comptes réels existants au moment de la migration sont marqués `beta_tester` (sauf `@daily-edge.local`), corrigeables depuis l'administration.

**Droits côté serveur.** Une seule fonction, `entitlement(user_id)`, renvoie `premium`, `standard` ou `none` (essai en cours, abonnement actif, délai de grâce, résilié jusqu'à la fin de la période payée, achat à vie, accord de l'administration, bêta). `is_premium` en reste un alias. `subscriptions` : `plan` (`standard`, `premium`), `status` (`trialing`, `active`, `grace`, `expired`, `canceled`), `trial_ends_at`, `provider` (`revenuecat`, `admin`, `dev` en local), `store_product_id`, `current_period_end`. Chaque limite est appliquée par la base : nombre d'habitudes actives, changement de programme, lecture des contenus Premium (RLS), contenu Premium jamais proposé par le moteur à un compte Standard, propositions du bilan et IA réservées à Premium.

**Fin de l'essai sans abonnement : blocage.** L'app s'ouvre sur l'écran d'abonnement. Restent accessibles : la lecture du carnet, l'export des données et la suppression du compte, les consentements, la déconnexion et « Restaurer mes achats ». Les écritures sont refusées par le serveur (`subscription_required`) ; aucun plan ni bilan n'est généré ; **aucune donnée n'est supprimée**.

**Passage de Premium à Standard.** Rien n'est supprimé : les habitudes au-delà de 3 sont mises en pause (les plus récentes), et un écran laisse choisir les 3 à garder (`choose_kept_habits`). Le programme en cours continue jusqu'à son jour 28.

**Niveau des contenus.** Chaque principe, exercice, modèle d'habitude et programme a un niveau (`standard` ou `premium`). Le catalogue publié le 30 novembre 2026 (115 principes, 287 exercices, 42 habitudes, 4 programmes ; liste figée dans `data/launch-catalogue.json`) est Standard ; tout contenu ajouté ensuite est Premium par défaut. Colonne « Niveau » (Standard / Premium) dans l'import ; absente ou vide : la règle du catalogue de lancement s'applique.

**Zones réservées à Premium** : un badge discret et un écran explicatif, jamais une fonction qui disparaît sans explication.

**Paiement** (lot 11b) : RevenueCat, deux droits (`standard`, `premium`, Premium incluant Standard) ; quatre abonnements dans un même groupe (`de_standard_monthly` 7,99 €, `de_standard_annual` 69 €, `de_premium_monthly` 14,99 €, `de_premium_annual` 119 € avec l'offre de lancement à 79 €), Premium au niveau supérieur du groupe ; hors groupe, l'achat unique `de_premium_lifetime` (249 €). Synchronisation par l'Edge Function `revenuecat-webhook` (secret d'en-tête, idempotente, journalisée), avec `sync-subscription` en secours.

**Relances de fin d'essai** (lot 11c) : bandeau dans l'app à partir du 10e jour ; notifications locales à J12, J14, J15 et J21 (rien après), dans le respect du consentement aux notifications, sans culpabilisation ni faux compte à rebours.

Précisions du 28 novembre 2026 (lot 8) :

- **Principe lu** : quand l'utilisateur ouvre sa fiche depuis Aujourd'hui ou touche « J'ai lu » (pas de détection du défilement, trop fragile). Enregistré sur le plan (`daily_plans.principle_read_at`, via `mark_principle_read`), donc identique sur tous les appareils.
- **Parcours du jour** : fonction pure testée (`dayJourney`), qui réutilise `habitStatusOn`. Exercice fait = au moins un exercice fait (version minimale et ajouts compris). Habitudes = toutes celles attendues ce jour faites (« fait dans la période » compte, « À l'occasion » exclue) ; la pastille est remplie quand aucune habitude n'est attendue. Toucher une pastille fait défiler jusqu'à sa carte ; VoiceOver lit l'état (« Exercice : fait »).
- **Pastilles des onglets** : fonction pure `tabBadges`, calculée à partir des données déjà en cache (abonnement au cache, aucun appel réseau dédié) ; VoiceOver lit la raison (« Progression, bilan en attente »).
- **Une seule superposition par ouverture** : une fonction pure (`overlayToShow`) choisit, par priorité, la visite guidée, puis une célébration, puis l'astuce du jour ; un seul des trois est montré, les autres attendent l'ouverture suivante.
- **Visite guidée** (5 bulles : principe, exercice, pourquoi aujourd'hui, habitudes, check-in) : superposition maison au-dessus d'Aujourd'hui, « Passer » toujours visible en bas, VoiceOver annonce chaque bulle, animations désactivées avec « Réduire les animations ». Elle n'est montrée que dans les 7 jours qui suivent l'onboarding (compté depuis `onboarded_at`, pas depuis le début du programme, qu'un changement de programme remet à zéro) ; les comptes onboardés depuis plus de 7 jours ne la voient pas.
- **Astuces** : du jour 2 au jour 7, au plus une par jour ; les jours manqués sont rattrapés dans l'ordre. Une astuce vue ne revient jamais.
- **Étapes célébrées** : 7 jours de série, semaine 1 (jour de programme 8 à 14), programme terminé (depuis 7 jours au plus), objectif atteint (`goals.achieved_at` dans les 7 derniers jours). Chacune n'est célébrée qu'une fois ; une étape atteinte depuis longtemps est enregistrée sans être montrée.
- **État du guide** côté serveur : table `user_guide_state` (visite finie ou passée, astuces vues, étapes célébrées), lecture seule pour l'utilisateur, écrite par `finish_guided_tour`, `mark_tip_seen` et `mark_milestone_celebrated` (listes fermées, ajout seulement : rien n'est jamais réécrit).
- **Mes notes** : table `notes`, une note par principe, exercice ou habitude, 2 000 caractères au plus ; carte « Mon carnet » sur les fiches, onglet « Mes notes » dans la Bibliothèque. Jamais lues par l'IA (cas ajouté au test de minimisation) ; « Partager avec le coach » au lot 9.
- Le défilement ferme le clavier (champs de texte sur plusieurs lignes).

## 4. Contenu

Hiérarchie : Source → Principe → Exercice. 7 domaines : Clarté & objectifs, Discipline & habitudes, Argent & patrimoine, Entreprise & carrière, Mental & croyances, Relations & réseau, Énergie & santé (hygiène de vie générale, jamais médical).

Catalogue actuel (export dans `data/`) : 15 sources, 115 principes, 287 exercices, 42 modèles d'habitudes, 4 programmes de 28 jours (112 étapes), tous au statut Validé et bilingues.

Métadonnées d'un exercice : durée (min), difficulté 1–5, énergie (Basse / Moyenne / Haute), moment (Matin / Journée / Soir / Indifférent), type (Écriture / Réflexion / Action / Visualisation / Apprentissage / Social), domaine, principes, personas (« Tous » ou liste), blocages traités (« — » si aucun), prérequis (« — » si aucun), délai de répétition en jours (« Non » = jamais répété), preuve (Case à cocher / Texte libre / Valeur chiffrée), statut.

Correspondance des statuts : Brouillon → `draft`, En relecture → `review`, Validé → `published`, Rejeté → `retired`. Un contenu retiré n'est jamais supprimé (cohérence de l'historique).

Règles éditoriales : principes reformulés, jamais de citation longue ; exercices à l'impératif avec un résultat observable ; toute visualisation ou affirmation suivie d'une action ou d'un plan si-alors ; tout contenu généré par IA passe par « en relecture ».

## 5. Moteur de plan

Le plan du lendemain est créé à la validation du check-in du soir, sinon par pg_cron à 2 h (heure locale de l'utilisateur), sinon à la première ouverture de la journée. Règles précisées le 22 novembre 2026 (lot 3) ; implémentation : `supabase/functions/_shared/engine/`.

### 5.0 Principes du moteur

- `buildPlan(input)` est une fonction pure et déterministe : la date du plan est passée en entrée, jamais lue dans l'horloge. Toutes les dates sont des dates locales dans le fuseau de l'utilisateur.
- Le check-in pris en compte est celui de la veille (J-1). Sans check-in la veille : temps disponible = `daily_minutes` du profil (15 s'il est vide ; « 45 et plus » compte pour 45), énergie supposée à 3. Sans consentement au check-in, l'énergie et l'humeur sont vides et l'énergie vaut aussi 3.
- Énergie du jour → énergie requise acceptée : 1–2 → Basse uniquement ; 3 → Basse ou Moyenne ; 4–5 → toutes.
- Niveau → difficulté maximale : débutant 2, intermédiaire 3, avancé 4 (5 au plus après une montée de niveau).
- « Activité » d'une journée = au moins un exercice fait, une habitude cochée ou un check-in. Le jour de l'onboarding compte comme une activité.

### 5.1 Choix du mode

Ordre : reprise, sinon minimal, sinon normal.

1. **Reprise** (code `recovery`, affichée « Reprise ») : aucune activité pendant les 3 jours complets qui précèdent la date du plan (J-1, J-2 et J-3). Un compte onboardé à J-3 ou après n'est jamais en reprise. Exercice minimal de l'étape en cours ; le programme n'avance pas.
2. **Minimal** si l'une des conditions est vraie : énergie de la veille ≤ 2 ; temps disponible ≤ 5 min ; réalisation < 50 % calculée sur les jours qui avaient un plan parmi les 3 derniers (règle non appliquée s'il y en a moins de 2) ; humeur ≤ 2 les 5 derniers jours (le message bienveillant et les ressources d'aide viendront plus tard). « Charge réduite d'un cran » = ce mode minimal.
3. **Normal** sinon.

**Pendant un programme** : un seul exercice (principal en mode normal, minimal en mode minimal ou reprise) et le principe de l'étape (`program_steps.principle_id`). Si l'exercice principal dépasse le temps disponible, l'exercice minimal le remplace et le mode passe à minimal. Le filtre d'énergie ne s'applique pas aux exercices du programme.

**Remplacement d'un exercice du programme** s'il a été sauté 2 fois ou plus (« Trop dur » compte comme un saut), noté 1/5 il y a moins de 60 jours, s'il lui manque un prérequis (par exemple si seule la version minimale d'un jour précédent a été faite) ou s'il n'est pas publié. Ordre : exercice plus court partageant le principe de l'étape et passant tous les filtres du § 5.2 ; sinon l'exercice minimal de l'étape ; sinon le meilleur candidat du catalogue. Le principe du jour reste celui de l'étape.

**Habitude introduite** : le jour où une étape introduit une habitude, le plan la propose (`daily_plans.introduced_habit_id`), sauf si l'utilisateur l'a déjà.

**Exercices ajoutés par l'utilisateur** (`plan_items.origin = 'user'`, depuis la bibliothèque) : l'avancement du programme et la règle « sauté 2 fois » ne tiennent compte que des exercices `engine` ; un ajout fait compte quand même comme activité et dans les taux (dont le taux de réalisation du mode minimal et la montée de niveau). Le moteur ne propose jamais un exercice déjà ajouté au plan du jour. Si l'exercice prévu par l'étape du programme fait partie des ajouts (ajouté avant le calcul du plan), le moteur l'adopte : il passe en `engine` à la position 1, sa réalisation fait avancer le programme, il ne compte plus dans la limite des 3 ajouts, et le plan est « touché » si l'item l'est déjà (règle `adopted_user_item`). Un plan qui n'a reçu que des ajouts reste « non touché » : le recalcul remplace les seuls exercices `engine` et conserve les ajouts, placés après.

**Changement de programme** : chaque plan enregistre son programme (`daily_plans.program_id`) ; si le programme du plan précédent diffère de celui du profil, le moteur repart du jour du profil (jour 1 après `change_program`).

**Avancement du programme** : seul le serveur le fait avancer. Le jour couvert par un plan est déduit du plan précédent : jour du plan précédent + 1 si son exercice (normal ou minimal) est « fait » et si ce n'était pas un plan de reprise, sinon le même jour. Recalculer un plan ne fait donc jamais avancer deux fois. `profiles.program_day` suit le plan le plus récent ; `program_day` et `program_start_date` ne sont écrits que par le serveur (et par `complete_onboarding`). Après le dernier jour du programme : mode catalogue.

### 5.2 Mode catalogue (après le jour 28 ou sans programme)

Filtres éliminatoires :

- jamais levés : exercice publié ; pas noté 1/5 depuis moins de 60 jours ; prérequis déjà faits ; durée ≤ temps disponible ;
- assouplissables : persona de l'utilisateur ou « Tous » ; énergie acceptée ; difficulté ≤ maximum du niveau ; délai de répétition respecté depuis la dernière réalisation (« Non » = jamais refait) ; exclusion des exercices sautés 2 fois.

**Assouplissement** si aucun candidat ne passe : lever dans cet ordre en s'arrêtant dès qu'il y a un candidat : délai de répétition, puis exclusion des exercices sautés 2 fois, puis difficulté maximale +1, puis énergie, puis persona. En dernier recours : tout exercice de 5 min au plus passant les filtres jamais levés. Chaque étape est une règle journalisée (`relaxed_*`).

Score des candidats (poids de départ, à recalibrer après 4 semaines de bêta) :

`score = 0,30 × domaine + 0,25 × blocage + 0,15 × affinité + 0,15 × nouveauté + 0,15 × équilibre`

- domaine : 1 / 0,75 / 0,5 selon le rang dans les domaines prioritaires, 0 sinon ;
- blocage : 1 si l'exercice traite un blocage de l'utilisateur ;
- affinité : note moyenne des exercices du même domaine ramenée entre 0 et 1 ; valeur neutre 0,5 tant qu'il y a moins de 10 exercices notés ;
- nouveauté : 1 si jamais proposé, sinon min(1, jours depuis la dernière proposition / 30) ;
- équilibre : 1 − part du domaine dans les exercices proposés sur 14 jours.
  Égalité départagée par l'identifiant (déterminisme).

Nombre d'exercices : 1, ou 2 si le mode est normal et le temps disponible d'au moins 30 min (le second différent et tenant dans le temps restant). En mode minimal ou reprise : 1 exercice de 5 min au plus. Principe du jour : premier principe de l'exercice principal.

### 5.3 Règles d'ajustement

| Condition                                                                                                                                                                              | Action                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Réalisation < 50 % sur les jours avec plan parmi les 3 derniers (≥ 2 jours)                                                                                                            | Mode minimal                                                                                                                                                  |
| Réalisation > 85 % sur les 7 derniers jours, tous avec plan                                                                                                                            | Difficulté maximale +1 ce jour-là en mode catalogue (montée durable via `profile_stats` au lot 5)                                                             |
| Énergie ≤ 2 la veille                                                                                                                                                                  | Mode minimal ; deux jours de suite : règle journalisée                                                                                                        |
| Humeur ≤ 2 pendant 5 jours                                                                                                                                                             | Mode minimal dès le lot 3 ; message bienveillant + ressources d'aide (en France, le 3114), sans diagnostic, au lot 8                                          |
| Habitude < 30 % sur 14 jours                                                                                                                                                           | Le bilan propose de la simplifier ou de la remplacer (lot 6)                                                                                                  |
| Exercice sauté 2 fois (« Trop dur » compris)                                                                                                                                           | Remplacé par un exercice plus court du même principe                                                                                                          |
| 3 jours complets sans activité                                                                                                                                                         | Plan de reprise doux                                                                                                                                          |
| Objectif en retard de plus de 20 % (valeur actuelle < 80 % de la trajectoire linéaire de 0 à la cible entre la création et l'échéance), avec une valeur saisie il y a 14 jours au plus | Détecté et journalisé dès le lot 3 ; jamais sur une valeur nulle ou périmée ; le bilan propose de réviser l'échéance ou de mettre à jour l'avancement (lot 6) |

Principe du jour (décision du 20 novembre 2026) :

- **Pendant un programme**, le principe de l'étape fait foi (`program_steps.principle_id`), même s'il ne fait pas partie des principes de l'exercice principal. L'import signale ces cas par un avertissement (actuellement PR2 J5, PR2 J14 et PR3 J16).
- **En mode catalogue** (après le jour 28 ou sans programme), c'est le premier principe de l'exercice principal (`exercise_principles.position = 1`).

### 5.4 « Pourquoi aujourd'hui » et IA

- Gratuit : phrase construite par des modèles FR et EN, choisis selon la règle déclenchée la plus prioritaire (reprise, énergie basse, peu de temps, humeur basse, réalisation faible, remplacement, montée de niveau, thème de la semaine, programme terminé, domaine prioritaire, variété). Exemples : « Ton énergie était basse hier : voici une version courte pour garder le rythme. », « Semaine 2 de ton programme : priorités et focus. ». Le texte est enregistré dans la langue du profil (`daily_plans.why_today`) ; la clé du modèle et ses paramètres sont conservés dans `engine_decisions.why`.
- Premium avec consentement IA : le LLM reçoit un profil résumé et pseudonymisé (ni nom ni e-mail), les 3 derniers check-ins et les 10 meilleurs candidats ; il choisit 1 à 3 exercices parmi les identifiants fournis, personnalise la consigne et rédige le « pourquoi aujourd'hui » en 2 phrases maximum, dans la langue de l'utilisateur. Sortie JSON validée par schéma ; en cas d'échec, repli sur le meilleur score sans personnalisation.
- Bilan hebdo premium : les propositions restent calculées par les règles ; le LLM rédige le résumé et reformule le texte de chaque proposition, sans pouvoir en ajouter, en retirer ni en modifier les paramètres. En gratuit, résumé chiffré et textes standard.

Précisions du 27 novembre 2026 (lot 7) :

- Éligibilité : premium (`is_premium`), `consent_ai` vrai, compte non en cours de suppression, IA configurée côté serveur.
- `generate-plan` enregistre d'abord le plan des règles et répond tout de suite (`daily_plans.ai_status = pending`) ; l'enrichissement se fait ensuite en arrière-plan (`EdgeRuntime.waitUntil`). Il n'est appliqué (`apply_plan_enrichment`) que si le plan n'a été ni recalculé ni touché entre-temps ; sinon le plan des règles reste (`ai_status = fallback`). L'utilisateur n'attend jamais l'IA ; Aujourd'hui recharge le plan toutes les 3 s pendant 30 s au plus tant que l'enrichissement est en cours.
- Mode catalogue : l'IA choisit 1 à 3 exercices parmi les 10 meilleurs candidats fournis, dans le budget de temps du jour. Mode programme : elle garde l'exercice de l'étape et personnalise seulement la consigne et le « pourquoi aujourd'hui ». Consigne de 400 caractères au plus, sans changer la nature de l'exercice ; « pourquoi aujourd'hui » de 2 phrases au plus, dans la langue de l'utilisateur. Sortie validée par zod ; un identifiant hors candidats, un autre exercice en mode programme ou une réponse invalide entraînent un repli complet sur les règles. Dépassement du budget (correction du 22 novembre 2026, prompt `plan-v2`) : les exercices sont gardés dans l'ordre choisi par le modèle et les derniers sont retirés jusqu'à tenir dans le budget, journalisé `trimmed_to_budget` (`llm_calls.detail`) ; repli complet seulement si le premier dépasse déjà. Le prompt donne la durée de chaque candidat et le total maximal.
- Dans l'app, la consigne personnalisée remplace la consigne d'origine, avec « Voir la consigne d'origine ».
- La génération de secours (pg_cron) n'appelle pas l'IA : un plan nocturne d'utilisateur éligible est enrichi à la première ouverture d'Aujourd'hui (une fois par plan). Même principe pour le bilan (`generate-review`, `apply_review_enrichment`).
- Données envoyées (minimisation) : profil résumé sans nom, e-mail ni identifiant (situation, niveau, persona, chronotype, motivation, minutes par jour, domaines prioritaires, freins), objectif (titre, pourquoi, cible et unité, échéance), chiffres des 3 derniers check-ins (énergie, humeur, temps), candidats avec leurs identifiants, titres, consignes et durées. Jamais le texte des réflexions ni des notes ; pour le bilan, des chiffres et des noms d'habitudes, les identifiants internes remplacés par des noms.
- Couche `_shared/llm/` : interface commune (messages, outils facultatifs, réponse en blocs de contenu avec tokens, `stream()` facultatif ; outils et streaming réservés à l'assistant du lot 9), fournisseurs Anthropic (SDK officiel) et Mistral, fournisseur factice pour les tests et la pile locale. Fournisseur, modèle et prix par variables d'environnement (`LLM_PROVIDER`, `LLM_MODEL`, `LLM_PRICE_*`), jamais écrits en dur ; modèle par défaut documenté : un petit modèle économique (`claude-haiku-5-5`, effort `low`). Délai de 8 s, une seule nouvelle tentative, puis repli sur les règles.
- Coût maîtrisé : au plus 3 appels IA par jour et par utilisateur, partagés entre plan et bilan (l'assistant aura son propre quota) ; une entrée identique (hachage `input_hash`) réutilise la réponse précédente sans appel ni décompte. Chaque appel est journalisé dans `llm_calls`.

Chaque calcul écrit une ligne dans `engine_decisions` (règles déclenchées, 10 meilleurs candidats avec le détail du score, pourquoi aujourd'hui, latence). Les appels IA sont journalisés dans `llm_calls`, reliés à la décision ou au bilan (décision du 21 novembre 2026).

### 5.4 bis Edge Function `generate-plan`

- L'utilisateur est identifié par son JWT, jamais par un paramètre ; le corps n'accepte que `{ "date" }` (aujourd'hui ou demain dans son fuseau, aujourd'hui par défaut). Profil non onboardé : erreur 409.
- Idempotente : si le plan de la date existe et qu'aucun de ses exercices n'a été touché, il est recalculé (même identifiant) ; sinon il est renvoyé tel quel.
- `daily_plans`, `plan_items`, `engine_decisions` et `profiles.program_day` sont écrits en une seule transaction (`save_daily_plan`, réservée au serveur).
- Recalcul après réalisation : quand l'exercice du jour J passe à « fait », le plan de J+1 doit être recalculé s'il existe et n'a pas été touché ; c'est ce qui fait avancer le programme si l'exercice est fait après le check-in. L'appel est déclenché par l'app (lot 4).

### 5.5 Rappels

Matin à `notify_morning` (« Ton exercice du jour est prêt »), soir à `notify_evening` (« 60 secondes pour ton check-in »).

Notifications locales (`expo-notifications`). L'autorisation est demandée une seule fois, à la première ouverture d'Aujourd'hui, après un écran d'explication ; « Plus tard » ou un refus ne déclenchent jamais de nouvelle demande et l'app fonctionne normalement. Les rappels sont replanifiés à chaque ouverture et à chaque changement d'heure ou de langue. Toucher le rappel du soir ouvre le check-in.

### 5.6 Génération de secours (pg_cron)

- Toutes les heures, pg_cron appelle (pg_net) l'Edge Function `generate-plans-batch`, protégée par un secret serveur (en-tête `x-batch-secret`, valeur dans Vault et dans le secret de fonction `PLANS_BATCH_SECRET`) ; elle n'accepte pas de JWT utilisateur. `generate-plan` reste réservée à l'utilisateur.
- Elle retient les utilisateurs onboardés pour qui il est entre 2 h et 5 h (5 h exclue) dans leur fuseau et qui n'ont pas de plan pour leur date locale (`users_due_for_plan`) : une exécution manquée est rattrapée l'heure suivante, sans doublon grâce à l'idempotence. Au plus 200 utilisateurs par exécution, le reste passe à l'heure suivante.
- Chaque plan est généré avec le même code que `generate-plan` (`_shared/plans/generatePlan.ts`).

## 6. Schéma de données (PostgreSQL)

Le schéma de référence est dans `supabase/migrations/` ; cette section en donne la vue d'ensemble. Les libellés français du catalogue sont convertis en codes anglais (types énumérés) par `scripts/import-catalog`.

Contenu (lecture seule côté app, `published` uniquement ; sources et tables de liaison lisibles par tous ; écriture réservée au rôle admin). Clés primaires = identifiants du catalogue (S01, P001, E001, H01, PR1) :

- `sources`, `principles`, `principle_sources` (position)
- `exercises` : domaine (un seul, colonne `domain`), `personas persona[]` (tableau vide = « Tous »), `blockers blocker[]`, `repeat_after_days` (NULL = « Non », jamais répété), `proof_type`, `status`. Décision du 20 novembre 2026 : tableaux typés à la place d'une table `exercise_tags`.
- `exercise_principles` (position ; 1 = principe principal), `exercise_prerequisites`
- `habit_templates` (`personas persona[]`, `frequency`), `habit_template_principles` (position)
- `programs`, `program_steps` (program_id, day_index, theme_fr/en, principle_id, main_exercise_id, minimal_exercise_id, introduced_habit_id)

Les textes FR/EN sont stockés en colonnes `*_fr` / `*_en` en V1 (une table `content_translations` reste possible en V2 pour d'autres langues).

Utilisateur (RLS sur `user_id = auth.uid()`, aucun accès anonyme) :

- `profiles` : user_id, display_name, locale, timezone, situation, priority_domains[] (3 max), blockers[], daily_minutes, chronotype, motivation_style, level, persona, program_id, program_start_date, program_day, notify_morning, notify_evening, consent_checkin, consent_ai, consent_at, role (user / admin, non modifiable par l'utilisateur), onboarded_at, deletion_requested_at (via `request_account_deletion` / `cancel_account_deletion`). Créé automatiquement à l'inscription (trigger sur `auth.users`), avec un abonnement `free`.
- `subscriptions` : user_id, plan (free / premium), provider, status, current_period_end
- `goals` : id, user_id, title, why, target_value, unit, deadline, current_value, current_value_updated_at (rempli par trigger à chaque saisie de la valeur), status
- `user_habits` : id, user_id, template_id (nullable), title, cue, minimal_version, frequency, active. Décision du 21 novembre 2026 : pour une habitude issue d'un modèle, title, cue et minimal_version restent NULL tant que l'utilisateur ne les modifie pas, et l'app affiche le texte du modèle dans la langue courante ; seul ce qui a été personnalisé est enregistré (par exemple un signal). Une habitude sans modèle doit avoir son propre titre (contrainte `template_id is not null or title is not null`). La fréquence est copiée du modèle à la création. `simplified` : version minimale devenue l'action principale (bilan hebdo). Au plus 6 habitudes actives.
- `habit_logs` : user_habit_id, user_id, date, done, minimal (coche en version minimale). Écriture limitée au jour même et à la veille dans le fuseau du profil (RLS).
- `checkins` : user_id, date, energy, mood, minutes_tomorrow, reflection, note. Écriture uniquement via `upsert_checkin` (date du jour, énergie et humeur vidées sans consentement).
- `daily_plans` : id, user_id, date (unique par utilisateur), principle_id, mode (normal / minimal / recovery, affiché « Reprise »), program_day (NULL en mode catalogue), why_today, introduced_habit_id (habitude proposée par l'étape du jour), program_id (programme du plan), generated_at (NULL tant que le moteur n'a pas calculé le plan : plan vide créé par un ajout ; la génération de secours le reprend)
- `plan_items` : id, plan_id, user_id, exercise_id, position, origin (engine / user), adopted (exercice de l'étape adopté parmi les ajouts : redevient un ajout `user` si un recalcul ne le retient plus, et compte alors de nouveau dans la limite des 3 ajouts), personalized_instructions, status (todo / done / skipped / too_hard), proof_value, rating, completed_at. « Touché » ne considère que les items `engine`.

Cohérence du `user_id` recopié dans `habit_logs` et `plan_items` (pour des politiques RLS simples) : clés étrangères composites `habit_logs (user_habit_id, user_id) → user_habits (id, user_id)` et `plan_items (plan_id, user_id) → daily_plans (id, user_id)`. Un utilisateur ne peut donc pas écrire de log sur l'habitude d'un autre.

Fin de l'onboarding : fonction `complete_onboarding` (security invoker), qui écrit en une transaction l'objectif, le profil (réponses, persona déduit du programme choisi, programme, `program_start_date` = date du jour dans le fuseau de l'utilisateur, `program_day = 1`, consentements, `onboarded_at`) et les 3 habitudes. Elle refuse une échéance qui n'est pas dans le futur, un programme non publié, autre chose que 3 modèles d'habitude distincts et publiés, et un second appel.

Droits par table : CRUD complet sur ses lignes pour `goals`, `user_habits`, `habit_logs` (jour même et veille seulement), `favorites` ; lecture seule pour `checkins` (écriture via `upsert_checkin`) ; lecture seule pour `subscriptions`, `daily_plans`, `profile_stats` (écrites côté serveur) ; modification limitée à certaines colonnes pour `profiles` (jamais `role`, `program_day` ni `program_start_date`) et `weekly_reviews` (accepted). Depuis le lot 4, `plan_items` et `checkins` ne sont plus modifiables directement : résultats via `set_plan_item_result` (plan du jour seulement), check-in via `upsert_checkin`.

- `weekly_reviews` : id, user_id, week_start (lundi, unique par utilisateur), stats (jsonb), summary (texte rédigé par l'IA au lot 7), proposals (jsonb : type, priorité, paramètres), accepted (jsonb : réponse par index), generated_at
- `favorites` : user_id, entity_type (principle / exercise), entity_id
- `llm_calls.detail` (22 novembre 2026) : ajustement ou signalement d'un appel (`trimmed_to_budget`, `card_claimed_without_action`), visible dans le journal du moteur de l'admin ; `llm_calls.cache_read_tokens` et `cache_write_tokens` (23 novembre 2026).
- `llm_calls` (lot 7) : une ligne par appel IA logique (une nouvelle tentative compte dans le même appel) : user_id, feature (plan / review / assistant), local_date, provider, model, outcome (success / fallback / cache_hit / quota_exceeded), fallback_reason, attempts, input_tokens, output_tokens, cost_eur, latency_ms, input_hash, output (sortie validée, réutilisée pour une entrée identique), decision_id, review_id. Aucun accès direct des utilisateurs ; lecture admin par `admin_ai_cost_daily` et `admin_engine_log` ; incluse dans l'export. Les colonnes `llm_*` de `engine_decisions` ne sont plus utilisées.
- `daily_plans.ai_status` et `weekly_reviews.ai_status` (lot 7) : NULL (règles seules), pending, enriched, fallback.
- `app_settings` (lot 7) : réglages serveur (`allow_plan_toggle`), sans accès utilisateur ; exposés à l'app seulement par `get_app_flags()`.
- Objectifs : un trigger refuse une échéance nouvelle ou modifiée qui n'est pas dans le futur (fuseau du propriétaire), quel que soit le chemin d'écriture (lot 7).
- `profile_stats` : user_id, completion_7d, completion_by_domain (jsonb), energy_trend, avg_minutes, level, updated_at (recalculée chaque nuit)

Moteur : `engine_decisions` : id, user_id, plan_id, rules_fired[], candidates (jsonb), why (jsonb : clé, paramètres, texte), llm_model, llm_input_hash, llm_output (jsonb), fallback_used, latency_ms, created_at. Lecture réservée aux admins. Fonctions serveur (service_role uniquement) : `save_daily_plan` (enregistrement transactionnel et idempotent d'un plan) et `engine_exercise_history` (historique agrégé par exercice).

Lot 8 :

- `notes` : id, user_id, entity_type (principle / exercise / habit), entity_id (vérifié par trigger ; une habitude doit appartenir à l'auteur, sa note est supprimée avec elle), body (1 à 2 000 caractères), created_at, updated_at ; unique (user_id, entity_type, entity_id) ; CRUD sur ses lignes, seul le texte est modifiable.
- `user_guide_state` : user_id, tour_finished_at, tour_skipped, tips_seen (jsonb : astuce → date), milestones (jsonb : étape → date), updated_at ; lecture de sa ligne, écriture par RPC uniquement.
- `daily_plans.principle_read_at` (`mark_principle_read`) et `goals.achieved_at` (trigger au passage à « atteint »).

Lot 9 :

- `assistant_threads` : id, user_id, title, summary, summarized_until, last_message_at, created_at.
- `assistant_messages` : id, thread_id, user_id, role (user / assistant / tool), content, tool_calls (jsonb), action_id, distress, created_at.
- `assistant_actions` : id, user_id, thread_id, type, params (jsonb), status (pending / applied / cancelled / failed), expires_at, result, created_at, resolved_at.
- Lecture de ses lignes seulement ; écritures par l'Edge Function et par RPC (`confirm_assistant_action`, `cancel_assistant_action`, `delete_assistant_thread`, `delete_assistant_history`). Purge à 90 jours, export, suppression avec le compte.
- `daily_plans.user_adjusted_at` (plan ajusté à la demande de l'utilisateur).

Dates utilisateur stockées en date locale, calculées avec `profiles.timezone`. Similarité entre exercices (pgvector) : reportée après la V1, le score d'affinité V1 se fonde sur les notes par domaine.

## 7. RGPD et sécurité

- Consentements explicites et séparés (check-in ; IA ; mesure d'audience, désactivée par défaut) ; l'app fonctionne sans.
- Service réservé aux personnes de 18 ans ou plus : confirmation obligatoire en première étape de l'onboarding, enregistrée (`profiles.adult_confirmed_at`) et exigée par le serveur.
- Transparence de l'IA (AI Act, art. 50) : « Coach Edge est une IA » en tête de chaque conversation, et « Rédigé par l'IA » sur toute consigne personnalisée et tout « pourquoi aujourd'hui » écrit par l'IA.
- CGU, politique de confidentialité et mentions légales servies par le site `dailyedge.fr` (`/cgu`, `/confidentialite`, `/mentions-legales`, version anglaise sous `/en/`), accessibles depuis l'onboarding et les Réglages.
- Retours de la bêta (« Donner mon avis ») : texte libre avec la version de l'app, visible par l'administration seulement ; actions d'administration qui modifient un compte (premium accordé ou retiré) journalisées.
- Suivi des erreurs : Sentry (région UE), sans consentement car sans donnée personnelle (ni utilisateur, ni corps de requête, ni texte saisi ; e-mails, jetons et identifiants retirés des messages ; pas de capture d'écran).
- Mesure d'audience : PostHog (instance UE) seulement avec le consentement `profiles.consent_analytics` ; identifiant anonyme par installation (jamais d'`identify`), sans profil de personne, géolocalisation ni rejeu de session ; liste fermée d'événements sans texte. Le retrait du consentement coupe l'envoi et oublie l'identifiant local.
- Stockage local chiffré (AES, clé dans le trousseau de l'appareil) : session, brouillon d'onboarding, cache hors ligne et actions en attente.
- Hors ligne : le plan du jour, les résultats d'exercice et les coches restent utilisables et se synchronisent au retour du réseau ; le serveur fait foi en cas de conflit.
- Soutien : après 5 jours consécutifs d'humeur ≤ 2 (avec le consentement check-in), une carte bienveillante propose le 3114 (France) ou le numéro d'urgence local, une fois par épisode, sans diagnostic.
- Hébergement et traitement dans l'UE ; fournisseur LLM sans réutilisation des données pour l'entraînement, DPA signé.
- Le LLM ne reçoit jamais l'historique brut ni d'identifiant direct.
- Notes et réflexions ne sont jamais envoyées à l'IA ; seule exception : « Partager avec le coach » (§ 3.10), un texte à la fois, par action explicite.
- Conversations avec l'assistant conservées 90 jours, effaçables à tout moment.
- L'assistant reçoit le même contexte minimisé que la personnalisation (jamais de réflexion, de note, de nom ni d'e-mail) ; un texte partagé n'arrive que par action explicite de l'utilisateur.
- Export JSON en libre-service, suppression sous 30 jours, rectification dans les réglages.
- Journal du moteur purgé après 12 mois ; comptes inactifs 24 mois supprimés après préavis.
- RLS sur toutes les tables utilisateur, aucune clé de service dans l'app, MFA pour l'admin, sauvegardes quotidiennes.
- Positionnement : coaching, sans promesse thérapeutique, médicale ou financière ; pas de mécanique culpabilisante.

## 8. Données de démonstration

Un utilisateur de démo (Entrepreneur, PR1, jour 10) avec 10 jours d'historique réaliste : check-ins, exercices faits ou sautés, habitudes cochées, pour que Progression et Bilan soient remplis dès le départ. Script séparé du seed de contenu, jamais exécuté en production.

Mise en œuvre (lot 6) : `npm run seed:demo` (`scripts/seed-demo/`), qui refuse de s'exécuter si l'URL Supabase n'est pas locale. Il recrée `demo@daily-edge.local` (connexion par code via Mailpit) : jour 10 de PR1 aujourd'hui, 11 jours d'historique (deux sauts, un jour à énergie 2 suivi d'une version courte), habitudes dont une rarement tenue, check-ins avec réflexions, objectif, temps déclaré optimiste, et le bilan de la semaine écoulée (généré par le code partagé), avec au moins deux propositions.

## 9. Indicateurs (cibles bêta)

Onboarding terminé 80 % · rétention J7 40 % · J30 25 % · check-in les jours actifs 50 % · réalisation des exercices 60 % · note moyenne ≥ 3,8 · ajustements acceptés 50 % · coût IA < 0,30 € par utilisateur actif et par mois.

Mise en œuvre (lot 10b) : écran « Indicateurs de la bêta » de l'administration (`admin_metrics`). Jour actif = un exercice fait, une habitude cochée ou un check-in ; rétention J7 (J30) = personnes ayant terminé l'onboarding dans la période et actives au moins un jour entre J+7 et J+13 (J+30 et J+36) ; coût IA ramené à 30 jours par utilisateur actif.

Calendrier indicatif : V1 publique en juin 2027, conditionnée aux résultats de la bêta.
