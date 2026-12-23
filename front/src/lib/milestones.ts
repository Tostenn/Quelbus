import {
  AndroidLogo,
  Boat,
  Broadcast,
  Buildings,
  Bus,
  ClockCountdown,
  DeviceMobile,
  Flag,
  GlobeSimple,
  MagnifyingGlass,
  MapPin,
  RedditLogo,
  Shuffle,
  TiktokLogo,
  Timer,
  UserPlus,
  UsersThree,
  WhatsappLogo,
  YoutubeLogo,
  type Icon,
} from '@phosphor-icons/react'

export type Milestone = {
  /** AAAA-MM-JJ, ou AAAA-MM si le jour exact n'est pas connu */
  date: string
  icon: Icon
  title: string
  text?: string
  /** Page du site (« /… ») ou adresse externe */
  link?: { label: string; href: string }
  /** Personne qui rejoint le projet : sa photo remplace l'icône */
  person?: { name: string; photo: string }
}

/**
 * Grandes étapes du projet, de la plus récente à la plus ancienne (page /parcours) : ajouter les nouvelles en haut.
 * Dates : historique git pour les fonctions, date de publication pour les vidéos, les messages Reddit et l'application.
 */
export const MILESTONES: Milestone[] = [
  {
    date: '2026-12-23',
    icon: Timer,
    title: 'Quand arrive le bus que vous voyez en direct',
    text: 'Un bus est suivi en direct sur votre ligne ? QuelBus calcule dans combien de minutes il arrive à votre arrêt, d’après sa position et le temps habituel entre deux arrêts.',
    link: { label: 'Voir les passages près de moi', href: '/en-direct' },
  },
  {
    date: '2026-12-18',
    icon: AndroidLogo,
    title: 'L’application Android',
    text: 'La recherche, les lignes et les bus en direct dans une application, à installer depuis ce site.',
    link: { label: 'Installer l’application', href: '/application' },
  },
  {
    date: '2026-11',
    icon: TiktokLogo,
    title: 'QuelBus sur TikTok',
    text: 'Des vidéos courtes pour montrer comment trouver son bus.',
    link: { label: 'Le compte @quelbus', href: 'https://www.tiktok.com/@quelbus' },
  },
  {
    date: '2026-11-08',
    icon: ClockCountdown,
    title: 'Dans combien de minutes passe votre bus',
    text: 'Le prochain passage à l’arrêt près de vous, estimé d’après les trajets déjà partagés. Plus on est nombreux à partager, plus il y a de lignes estimées.',
    link: { label: 'Voir les passages près de moi', href: '/en-direct' },
  },
  {
    date: '2026-11-08',
    icon: Broadcast,
    title: 'Les bus en direct',
    text: 'Un voyageur appuie sur «\u00a0Je suis dans ce bus\u00a0», et les autres le voient avancer sur la carte.',
    link: { label: 'Voir les bus en direct', href: '/en-direct' },
  },
  {
    date: '2026-11-07',
    icon: Buildings,
    title: 'Quatre nouvelles villes, les prix et les horaires',
    text: 'Bouaké, Korhogo, San-Pédro et Yamoussoukro rejoignent Abidjan. Chaque ligne peut afficher son prix, la carte étudiant, le premier et le dernier départ.',
  },
  {
    date: '2026-11-03',
    icon: Shuffle,
    title: 'Les correspondances',
    text: 'Pas de ligne directe ? QuelBus dit où changer, avec tout le trajet sur une seule carte.',
  },
  {
    date: '2026-11-01',
    icon: UserPlus,
    title: 'Boubacar Sow rejoint le projet',
    text: 'Il participe au partage par WhatsApp, fournit les horaires des lignes et prend part à la réflexion sur la suite.',
    link: { label: 'Son profil LinkedIn', href: 'https://www.linkedin.com/in/boubacar-sow-705ba4434/' },
    person: { name: 'Boubacar Sow', photo: '/boubacar-sow.jpg' },
  },
  {
    date: '2026-10-31',
    icon: RedditLogo,
    title: 'L’annonce de la mise en ligne sur Reddit',
    text: 'Sur r/Cotedivoire : QuelBus est en ligne, «\u00a0Rejoins-moi ici\u00a0» est là, et la suite sera de prédire l’arrivée des bus.',
    link: { label: 'Lire sur Reddit', href: 'https://www.reddit.com/r/Cotedivoire/s/SZa5SkwjXV' },
  },
  {
    date: '2026-10-31',
    icon: GlobeSimple,
    title: 'quelbus.ci',
    text: 'QuelBus a sa propre adresse, en .ci.',
  },
  {
    date: '2026-10-31',
    icon: YoutubeLogo,
    title: 'La vidéo de présentation sur YouTube',
    text: 'QuelBus expliqué en 30 secondes.',
    link: { label: 'Regarder sur YouTube', href: 'https://www.youtube.com/watch?v=PMgsQNd7_Sw' },
  },
  {
    date: '2026-10-31',
    icon: MapPin,
    title: '«\u00a0Rejoins-moi ici\u00a0»',
    text: 'Partagez votre position sans définir de trajet, et on vous rejoint en bus.',
  },
  {
    date: '2026-10-25',
    icon: WhatsappLogo,
    title: 'Un trajet à partager sur WhatsApp',
    text: 'Envoyez votre destination : la personne voit quel bus prendre depuis là où elle est.',
  },
  {
    date: '2026-10-11',
    icon: RedditLogo,
    title: 'Premier message sur Reddit',
    text: 'QuelBus est présenté à r/Cotedivoire en version test, avec une demande : essayez vos trajets habituels et dites où il se trompe.',
    link: { label: 'Lire sur Reddit', href: 'https://www.reddit.com/r/Cotedivoire/s/x6H7KJi2dq' },
  },
  {
    date: '2026-10-11',
    icon: Bus,
    title: 'Quel bus prendre ? La première réponse',
    text: 'Les lignes d’Abidjan (SOTRA, gbakas, wôrô-wôrôs), la recherche d’un trajet direct, où monter et où descendre, une page et une carte par ligne, et le bouton pour signaler une erreur.',
    link: { label: 'Voir les lignes', href: '/lignes' },
  },
  {
    date: '2026-09-28',
    icon: Flag,
    title: 'Le départ',
    text: 'Une page de présentation, une liste d’inscrits, et un code ouvert à tous dès le premier jour.',
    link: { label: 'Le code sur GitHub', href: 'https://github.com/Tostenn/Quelbus' },
  },
]

/** Cap franchi par le site, calculé par l'API depuis les compteurs par jour (GET /api/stats/milestones). */
export type StatsMilestone = { date: string; counter: 'visits' | 'searches'; value: number }

const COUNTERS = {
  visits: { label: 'visites', icon: UsersThree },
  searches: { label: 'trajets recherchés', icon: MagnifyingGlass },
}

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
    step: {
      date,
      icon: COUNTERS[counter].icon,
      title: `Cap des ${value.toLocaleString('fr-FR')} ${COUNTERS[counter].label} franchi`,
    },
  }))
  // Tri stable : le même jour, le cap passe avant les étapes écrites
  return [...caps, ...MILESTONES.map((step, i) => ({ day: days[i], step }))]
    .sort((a, b) => b.day.localeCompare(a.day))
    .map(({ step }) => step)
}

export const UPCOMING: { icon: Icon; title: string }[] = [
  { icon: DeviceMobile, title: 'L’application sur le Play Store et sur iPhone' },
  { icon: Boat, title: 'Les bateaux-bus et le métro' },
]
