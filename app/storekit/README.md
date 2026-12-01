# StoreKit Configuration (simulateur iOS)

`DailyEdge.storekit` reproduit localement les produits d'App Store Connect : groupe d'abonnements
« Daily Edge » (Premium au niveau 1, Standard au niveau 2, pour la montée et la descente de gamme),
`de_premium_annual` avec l'offre « payée d'avance » à 79 € la première année, `de_premium_monthly`,
`de_standard_annual`, `de_standard_monthly`, et l'achat unique `de_premium_lifetime` (Fondateurs).

Utilisation (development build, pas Expo Go) : Xcode > Product > Scheme > Edit Scheme > Run >
Options > StoreKit Configuration > `DailyEdge.storekit`. Les achats sont alors simulés par Xcode
(aucun paiement, transactions visibles dans Debug > StoreKit > Manage Transactions).

RevenueCat ne reçoit pas ces transactions locales comme des achats du store : pour tester le
webhook et la synchronisation de bout en bout, utiliser le bac à sable Apple (compte de test
App Store Connect) avec un build TestFlight ou un development build sans fichier StoreKit.
