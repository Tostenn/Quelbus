import { API_URL } from './config'
import type { Fare, Schedule } from './fares'

export type Profile = 'utilisateur' | 'contributeur' | 'les_deux'

export type SubscriberPayload = {
  first_name: string
  last_name: string
  email: string
  profile: Profile
  message: string
  website: string
}

export type FieldErrors = Partial<Record<keyof SubscriberPayload, string>>

export type SubmitResult =
  | { ok: true; message: string; created: boolean }
  | { ok: false; message: string; errors: FieldErrors }

export async function submitSubscriber(payload: SubscriberPayload): Promise<SubmitResult> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api/subscribers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    return {
      ok: false,
      message: 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
      errors: {},
    }
  }

  const data = await response.json().catch(() => ({}))

  if (response.ok) {
    // 201 : nouvelle inscription (email de confirmation envoyé) ; 200 : adresse déjà inscrite.
    return { ok: true, message: data.message ?? 'Merci, votre inscription est enregistrée.', created: response.status === 201 }
  }

  if (response.status === 422) {
    const errors: FieldErrors = {}
    for (const [field, messages] of Object.entries<string[]>(data.errors ?? {})) {
      errors[field as keyof SubscriberPayload] = messages[0]
    }
    return { ok: false, message: 'Certains champs sont à corriger.', errors }
  }

  if (response.status === 429) {
    return { ok: false, message: 'Trop de tentatives. Patientez une minute puis réessayez.', errors: {} }
  }

  return { ok: false, message: 'Une erreur est survenue. Réessayez dans un instant.', errors: {} }
}


export type LineType = 'sotra' | 'gbaka' | 'woro-woro' | 'autre'

export type Place = { name: string; lat: number; lng: number }

export type Suggestion = Place & { stops: number }

export type ResultStop = { id: number; name: string; slug: string; lat: number; lng: number; walk: number }

export type SearchResult = {
  line: { id: number; ref: string | null; name: string; slug: string; type: LineType } & Partial<Fare>
  direction: {
    id: number
    name: string
    origin_label: string | null
    destination_label: string | null
    /** Absent des recherches enregistrées avant les horaires */
    schedules?: Schedule[]
  }
  board: ResultStop
  alight: ResultStop
  stops: number
  walk: number
}

/** Une étape d'une combinaison : `board.walk` est la marche pour rejoindre l'arrêt (depuis le départ ou la ligne précédente). */
export type CombinationLeg = Omit<SearchResult, 'walk'> & { lines_here: number }

export type Combination = { legs: CombinationLeg[]; changes: number; walk: number; stops: number; score: number }

export type SearchResponse = {
  radius: number
  requested_radius: number
  expanded: boolean
  walkable: boolean
  distance: number
  results: SearchResult[]
  /** Lignes à combiner, quand il n'y a pas de ligne directe à moins de 500 m à pied */
  combinations: Combination[]
  /** Ce qui est le plus pratique et s'affiche en premier */
  prefer: 'direct' | 'combinations'
}

export type SearchParams = { from: Place; to: Place; radius: number; types: LineType[] }

export async function fetchSuggestions(query: string, city?: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const params = new URLSearchParams({ q: query, ...(city ? { city } : {}) })
  const response = await fetch(`${API_URL}/api/suggest?${params}`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = await response.json()
  return data.data ?? []
}

export type NearestStop = { name: string; slug: string; walk: number }

// Arrêt le plus proche d'une position (500 m au plus), ou null
export async function fetchNearestStop(lat: number, lng: number, signal?: AbortSignal): Promise<NearestStop | null> {
  const query = new URLSearchParams({ lat: lat.toFixed(6), lng: lng.toFixed(6) })
  const response = await fetch(`${API_URL}/api/nearest-stop?${query}`, { headers: { Accept: 'application/json' }, signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()).data ?? null
}

export async function fetchSearch({ from, to, radius, types }: SearchParams, signal?: AbortSignal): Promise<SearchResponse> {
  const query = new URLSearchParams({
    from_lat: String(from.lat),
    from_lng: String(from.lng),
    to_lat: String(to.lat),
    to_lng: String(to.lng),
    radius: String(radius),
    // Pour l'index des trajets recherchés
    from_name: from.name.slice(0, 120),
    to_name: to.name.slice(0, 120),
  })
  types.forEach((type) => query.append('types[]', type))

  const response = await fetch(`${API_URL}/api/search?${query}`, { headers: { Accept: 'application/json' }, signal })
  if (response.status === 429) throw new Error('Trop de recherches. Patientez une minute puis réessayez.')
  if (!response.ok) throw new Error('La recherche a échoué. Réessayez dans un instant.')
  return response.json()
}

export type RouteStop = { id: number; name: string; slug: string; lat: number; lng: number }

// Trajet déjà recherché, page /trajets/:slug
export type RouteDetail = {
  slug: string
  from: RouteStop
  to: RouteStop
  search: SearchResponse
  to_same_place: { slug: string; name: string }[]
  from_same_place: { slug: string; name: string }[]
}

export type LineSummary = {
  id: number
  ref: string | null
  name: string
  slug: string
  type: LineType
  category: string | null
  directions_count: number
  city: string | null
  fare: number | null
  accepts_student_card: boolean | null
}

export type StopSummary = { id: number; name: string; slug: string; lat: number; lng: number }

export type CityRef = { slug: string; name: string; bounds: [number, number, number, number] }

export type LineDetail = Omit<LineSummary, 'directions_count' | 'city'> & {
  operator: string | null
  city: CityRef | null
  fare_type: string | null
  directions: {
    id: number
    name: string
    is_loop: boolean
    /** Seuls les terminus sont connus : arrêts intermédiaires et tracé restent à relever. */
    is_partial: boolean
    schedules: Schedule[]
    /** Des passages relevés : on peut estimer le prochain bus (lib/arrivals) */
    has_history?: boolean
    geometry?: [number, number][][]
    stops: StopSummary[]
  }[]
}

export type StopDetail = StopSummary & {
  city: CityRef | null
  lines: { line: Pick<LineSummary, 'id' | 'ref' | 'name' | 'slug' | 'type'>; direction: { id: number; name: string } }[]
  nearby: { id: number; name: string; slug: string; walk: number }[]
}

export type LineRef = StopDetail['lines'][number]['line']

/** Arrêts voisins regardés en plus du plus proche : les quais d'un même lieu sont souvent séparés */
const NEAR_STOPS = 3
const NEAR_WALK_M = 250

/** Lignes qui passent autour d'une position (bus SOTRA d'abord), pour dire dans laquelle on est. */
export async function fetchLinesNear(lat: number, lng: number, signal?: AbortSignal): Promise<LineRef[]> {
  const fetchStop = async (slug: string): Promise<StopDetail> => {
    const response = await fetch(`${API_URL}/api/stops/${encodeURIComponent(slug)}`, { headers: { Accept: 'application/json' }, signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return (await response.json()).data
  }
  const nearest = await fetchNearestStop(lat, lng, signal)
  if (!nearest) return []
  const stop = await fetchStop(nearest.slug)
  const others = await Promise.allSettled(
    stop.nearby
      .filter((s) => s.walk <= NEAR_WALK_M)
      .slice(0, NEAR_STOPS)
      .map((s) => fetchStop(s.slug)),
  )
  const stops = [stop, ...others.flatMap((o) => (o.status === 'fulfilled' ? [o.value] : []))]
  const lines = new Map(stops.flatMap((s) => s.lines.map(({ line }) => [line.id, line] as const)))
  return [...lines.values()].sort((a, b) => Number(b.type === 'sotra') - Number(a.type === 'sotra'))
}

export const REPORT_KINDS = {
  arret_manquant: 'Arrêt manquant',
  arret_mal_place: 'Arrêt mal placé ou mal nommé',
  ordre_faux: 'Ordre des arrêts faux',
  ligne_ne_passe_plus: 'La ligne ne passe plus par là',
  ligne_manquante: 'Ligne manquante',
  autre: 'Autre',
} as const

export type ReportPayload = {
  page: string
  line_id?: number
  stop_id?: number
  kind: keyof typeof REPORT_KINDS | ''
  message: string
  email: string
  website: string
}

export type ReportResult = { ok: true; message: string } | { ok: false; message: string; errors: Record<string, string> }

export async function submitReport(payload: ReportPayload): Promise<ReportResult> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    return { ok: false, message: 'Impossible de joindre le serveur. Vérifiez votre connexion.', errors: {} }
  }

  const data = await response.json().catch(() => ({}))
  if (response.ok) return { ok: true, message: data.message ?? 'Merci !' }
  if (response.status === 422) {
    const errors: Record<string, string> = {}
    for (const [field, messages] of Object.entries<string[]>(data.errors ?? {})) errors[field] = messages[0]
    return { ok: false, message: 'Certains champs sont à corriger.', errors }
  }
  if (response.status === 429) return { ok: false, message: 'Trop d’envois. Patientez une minute.', errors: {} }
  return { ok: false, message: 'Une erreur est survenue. Réessayez dans un instant.', errors: {} }
}
