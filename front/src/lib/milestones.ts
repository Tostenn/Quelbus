export type Milestone = {
  /** AAAA-MM-JJ, ou AAAA-MM si le jour exact n'est pas connu */
  date: string
  title: string
  text?: string
  /** Page du site (« /… ») ou adresse externe */
  link?: { label: string; href: string }
}

/**
 * Grandes étapes du projet, de la plus récente à la plus ancienne (page /parcours) : ajouter les nouvelles en haut.
 * Dates : historique git pour les fonctions, date de publication pour les vidéos, les messages Reddit et l'application.
 */
export const MILESTONES: Milestone[] = [
  {
    date: '2026-12-18',
    title: 'L’application Android',
    text: 'La recherche, les lignes et les bus en direct dans une application, à installer depuis ce site.',
    link: { label: 'Installer l’application', href: '/application' },
  },
  {
    date: '2026-11',
    title: 'QuelBus sur TikTok',
    text: 'Des vidéos courtes pour montrer comment trouver son bus.',
    link: { label: 'Le compte @quelbus', href: 'https://www.tiktok.com/@quelbus' },
  },
  {
    date: '2026-11-08',
    title: 'Les bus en direct',
    text: 'Un voyageur appuie sur «\u00a0Je suis dans ce bus\u00a0», et les autres le voient avancer sur la carte. Ces trajets servent aussi à estimer les prochains passages.',
    link: { label: 'Voir les bus en direct', href: '/en-direct' },
  },
  {
    date: '2026-11-07',
    title: 'Quatre nouvelles villes, les prix et les horaires',
    text: 'Bouaké, Korhogo, San-Pédro et Yamoussoukro rejoignent Abidjan. Chaque ligne peut afficher son prix, la carte étudiant, le premier et le dernier départ.',
  },
  {
    date: '2026-11-03',
    title: 'Les correspondances',
    text: 'Pas de ligne directe ? QuelBus dit où changer, avec tout le trajet sur une seule carte.',
  },
  {
    date: '2026-10-31',
    title: 'L’annonce de la mise en ligne sur Reddit',
    text: 'Sur r/Cotedivoire : QuelBus est en ligne, «\u00a0Rejoins-moi ici\u00a0» est là, et la suite sera de prédire l’arrivée des bus.',
    link: { label: 'Lire sur Reddit', href: 'https://www.reddit.com/r/Cotedivoire/s/SZa5SkwjXV' },
  },
  {
    date: '2026-10-31',
    title: 'quelbus.ci',
    text: 'QuelBus a sa propre adresse, en .ci.',
  },
  {
    date: '2026-10-31',
    title: 'La vidéo de présentation sur YouTube',
    text: 'QuelBus expliqué en 30 secondes.',
    link: { label: 'Regarder sur YouTube', href: 'https://www.youtube.com/watch?v=PMgsQNd7_Sw' },
  },
  {
    date: '2026-10-31',
    title: '«\u00a0Rejoins-moi ici\u00a0»',
    text: 'Partagez votre position sans définir de trajet, et on vous rejoint en bus.',
  },
  {
    date: '2026-10-25',
    title: 'Un trajet à partager sur WhatsApp',
    text: 'Envoyez votre destination : la personne voit quel bus prendre depuis là où elle est.',
  },
  {
    date: '2026-10-11',
    title: 'Premier message sur Reddit',
    text: 'QuelBus est présenté à r/Cotedivoire en version test, avec une demande : essayez vos trajets habituels et dites où il se trompe.',
    link: { label: 'Lire sur Reddit', href: 'https://www.reddit.com/r/Cotedivoire/s/x6H7KJi2dq' },
  },
  {
    date: '2026-10-11',
    title: 'Quel bus prendre ? La première réponse',
    text: 'Les lignes d’Abidjan (SOTRA, gbakas, wôrô-wôrôs), la recherche d’un trajet direct, où monter et où descendre, une page et une carte par ligne, et le bouton pour signaler une erreur.',
    link: { label: 'Voir les lignes', href: '/lignes' },
  },
  {
    date: '2026-09-28',
    title: 'Le départ',
    text: 'Une page de présentation, une liste d’inscrits, et un code ouvert à tous dès le premier jour.',
    link: { label: 'Le code sur GitHub', href: 'https://github.com/Tostenn/Quelbus' },
  },
]

/** Cap franchi par le site, calculé par l'API depuis les compteurs par jour (GET /api/stats/milestones). */
export type StatsMilestone = { date: string; counter: 'visits' | 'searches'; value: number }

const COUNTER_LABELS = { visits: 'visites', searches: 'trajets recherchés' }

/** Étapes écrites à la main et caps franchis, mêlés du plus récent au plus ancien. */
export function buildTimeline(stats: StatsMilestone[]): Milestone[] {
  // Une étape sans jour précis garde sa place : elle prend la date de l'étape datée qui la suit dans la liste
  const days: string[] = []
  for (let i = MILESTONES.length - 1; i >= 0; i--) {
    const { date } = MILESTONES[i]
    days[i] = date.length === 10 ? date : (days[i + 1] ?? `${date}-01`)
  }
  const caps = stats.map(({ date, counter, value }) => ({
    day: date,
    step: { date, title: `Cap des ${value.toLocaleString('fr-FR')} ${COUNTER_LABELS[counter]} franchi` },
  }))
  // Tri stable : le même jour, le cap passe avant les étapes écrites
  return [...caps, ...MILESTONES.map((step, i) => ({ day: days[i], step }))]
    .sort((a, b) => b.day.localeCompare(a.day))
    .map(({ step }) => step)
}

export const UPCOMING = [
  'Dans combien de minutes arrive votre bus',
  'L’application sur le Play Store et sur iPhone',
  'Les bateaux-bus et le métro',
]
