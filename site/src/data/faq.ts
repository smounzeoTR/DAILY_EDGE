export interface FaqItem {
  question: string;
  answer: string;
}

export const faq: FaqItem[] = [
  {
    question: 'Que se passe-t-il après les 14 jours d’essai ?',
    answer:
      'Tu essaies Premium pendant 14 jours, sans carte bancaire. Ensuite, tu choisis ta formule : Standard (69 € par an ou 7,99 € par mois) ou Premium (119 € par an ou 14,99 € par mois). Sans abonnement, tes données sont conservées et tu retrouves tout dès que tu t’abonnes. Rien n’est prélevé sans ton accord.',
  },
  {
    question: 'Quelle différence entre Standard et Premium ?',
    answer:
      'Standard contient le rituel quotidien complet : le principe, l’exercice, le check-in du soir, 3 habitudes et leur carnet, le programme recommandé pour toi, la bibliothèque de lancement et ta progression sur 7 jours. Premium ajoute 6 habitudes, les 4 programmes, tous les nouveaux contenus, ta progression complète, le bilan de la semaine rédigé par l’IA et Coach Edge.',
  },
  {
    question: 'Combien de temps faut-il y consacrer chaque jour ?',
    answer:
      'Environ 10 minutes. Chaque soir, tu indiques le temps dont tu disposes le lendemain (5, 15 ou 30 minutes) et le plan s’ajuste. Les jours chargés, une version courte suffit.',
  },
  {
    question: 'Quelle différence avec une app de résumés de livres ?',
    answer:
      'Daily Edge ne te fait pas lire un résumé de plus. Chaque jour, un seul principe, puis un exercice concret à faire aujourd’hui et de petites habitudes. Le plan du lendemain tient compte de ce que tu as vraiment fait.',
  },
  {
    question: 'Où sont stockées mes données ?',
    answer:
      'En Europe, chez des hébergeurs européens ou dans leurs régions de l’Union européenne. Elles ne sont jamais revendues. Depuis l’app, tu peux exporter tes données ou supprimer ton compte à tout moment.',
  },
  {
    question: 'L’IA lit-elle ce que j’écris ?',
    answer:
      'Non. Tes notes et tes réflexions ne sont jamais lues par l’IA. La personnalisation par l’IA est facultative : elle ne reçoit que ton programme et ton rythme, sans ton nom ni ton e-mail. Seul un texte que tu choisis toi-même de partager avec Coach Edge lui est transmis.',
  },
  {
    question: 'Comment annuler mon abonnement ?',
    answer:
      'En deux gestes, depuis les réglages d’abonnement de ton téléphone (App Store ou Google Play). Tu gardes ta formule jusqu’à la fin de la période payée. Pour la liste d’attente, chaque e-mail contient un lien de désinscription.',
  },
  {
    question: 'Comment gagner des places dans la liste d’attente ?',
    answer:
      'Une fois ton inscription confirmée, tu reçois un lien personnel. Chaque personne qui s’inscrit avec ton lien et confirme son adresse te fait gagner 10 places.',
  },
];
