/**
 * « Je suis dans ce bus » : partage anonyme de la position pendant le trajet (back : TripController).
 *
 * Le partage vit hors des écrans : on peut changer de page, et sur Android verrouiller le téléphone.
 * Android : service de premier plan avec notification, lancé par l'usager (pas d'autorisation « toujours »).
 * iPhone : position suivie tant que l'app est à l'écran.
 */
import * as Location from 'expo-location'
import * as TaskManager from 'expo-task-manager'
import { useSyncExternalStore } from 'react'
import { PermissionsAndroid, Platform } from 'react-native'
import { postJson } from './http'

export type TripPhase = 'idle' | 'starting' | 'sharing' | 'ended' | 'off_route' | 'denied' | 'unavailable' | 'error' | 'timeout'

export type TripLine = { id: number; slug: string; title: string }

export type TripState = {
  phase: TripPhase
  line: TripLine | null
  /** Sens imposé au départ ou déduit des premiers points (null tant qu'on ne sait pas) */
  directionId: number | null
  sent: number
  pending: number
  /** Le dernier envoi a échoué : les points attendent le retour du réseau */
  offline: boolean
}

type Point = { lat: number; lng: number; accuracy: number | null; t: number }
type TripReply = { status: 'active' | 'ended' | 'off_route'; accepted: number; line_direction_id: number | null }
type Session = { id: string; token: string; startedAt: number }

const TASK = 'quelbus-trajet'
/** Envoi groupé : un lot toutes les 15 s environ */
const FLUSH_MS = 15000
/** Un envoi sans réponse après ce délai est considéré comme perdu */
const STALE_MS = 30000
const MAX_BATCH = 120
/** Oubli d'arrêter : le partage se coupe seul */
const MAX_TRIP_MS = 3 * 3600 * 1000

const IDLE: TripState = { phase: 'idle', line: null, directionId: null, sent: 0, pending: 0, offline: false }

let state = IDLE
let session: Session | null = null
let buffer: Point[] = []
let lastFlush = 0
let flushStarted = 0
let watch: Location.LocationSubscription | null = null
/** Change à chaque démarrage ou arrêt : une réponse d'un ancien voyage est ignorée */
let run = 0
const listeners = new Set<() => void>()

function update(patch: Partial<TripState>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export const getTrip = () => state
export const isSharing = (s: TripState) => s.phase === 'starting' || s.phase === 'sharing'

async function post<T>(path: string, body: object, token?: string): Promise<T> {
  return (await postJson<{ data: T }>(path, body, token ? { 'X-Trip-Token': token } : undefined)).data
}

/** Ajoute des positions, et envoie le lot quand c'est l'heure. Pas de minuterie : elles s'arrêtent écran éteint. */
export function addPositions(locations: Location.LocationObject[]) {
  if (!isSharing(state)) return
  buffer = [
    ...buffer,
    ...locations.map(({ coords, timestamp }) => ({
      lat: coords.latitude,
      lng: coords.longitude,
      accuracy: coords.accuracy === null ? null : Math.round(coords.accuracy),
      t: Math.round(timestamp),
    })),
  ].slice(-MAX_BATCH * 3)
  if (session && Date.now() - session.startedAt > MAX_TRIP_MS) {
    void stopTrip('timeout')
    return
  }
  if (Date.now() - lastFlush >= FLUSH_MS) void flush()
}

async function flush() {
  const current = session
  const now = Date.now()
  if (!current || !buffer.length || now - flushStarted < STALE_MS) return
  const mine = run
  flushStarted = now
  lastFlush = now
  const batch = buffer.slice(0, MAX_BATCH)
  const until = batch[batch.length - 1]!.t
  try {
    const reply = await post<TripReply>(`/trips/${current.id}/positions`, { points: batch }, current.token)
    if (mine !== run) return
    buffer = buffer.filter((p) => p.t > until)
    update({
      sent: state.sent + reply.accepted,
      pending: buffer.length,
      offline: false,
      directionId: reply.line_direction_id ?? state.directionId,
    })
    if (reply.status !== 'active') await stopTrip(reply.status)
  } catch {
    // Réseau coupé : les points restent dans le tampon, l'API ignore les doublons
    if (mine === run) update({ pending: buffer.length, offline: true })
  } finally {
    if (mine === run) flushStarted = 0
  }
}

// Défini au chargement du module (importé par app/_layout) : exigé par expo-task-manager
if (Platform.OS === 'android') {
  TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (!error && data?.locations) addPositions(data.locations)
  })
}

async function startTracking(line: TripLine) {
  const options = { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 0 }
  if (Platform.OS !== 'android') {
    watch = await Location.watchPositionAsync(options, (location) => addPositions([location]))
    return
  }
  // Sans cette autorisation (Android 13+), le partage marche mais sa notification reste cachée
  if (Number(Platform.Version) >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {})
  }
  await Location.startLocationUpdatesAsync(TASK, {
    ...options,
    foregroundService: {
      notificationTitle: 'Vous montrez votre bus en direct',
      notificationBody: `${line.title} · ouvrez QuelBus pour arrêter`,
      notificationColor: '#ce5b22',
      killServiceOnDestroy: true,
    },
  })
}

async function stopTracking() {
  watch?.remove()
  watch = null
  if (Platform.OS !== 'android') return
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK)
  } catch {
    // service déjà arrêté par le système
  }
}

/** Démarre le partage. Sans `directionId`, le serveur déduit le sens des premiers points. */
export async function startTrip(line: TripLine, directionId?: number): Promise<void> {
  if (isSharing(state)) await stopTrip()
  const mine = ++run
  buffer = []
  lastFlush = 0
  flushStarted = 0
  update({ ...IDLE, phase: 'starting', line, directionId: directionId ?? null })
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync()
    if (mine !== run) return
    if (!granted) {
      update({ phase: 'denied' })
      return
    }
    const enabled = await Location.hasServicesEnabledAsync()
    if (mine !== run) return
    if (!enabled) {
      update({ phase: 'unavailable' })
      return
    }
    const body = directionId ? { line_direction_id: directionId, client: 'app' } : { line_id: line.id, client: 'app' }
    const trip = await post<{ id: string; token: string }>('/trips', body)
    if (mine !== run) {
      // Arrêté pendant la création du voyage
      await post(`/trips/${trip.id}/end`, {}, trip.token).catch(() => {})
      return
    }
    session = { id: trip.id, token: trip.token, startedAt: Date.now() }
    await startTracking(line)
    if (mine !== run) {
      // Arrêté pendant le lancement du suivi ; un autre partage démarré entre-temps garde le sien
      if (!isSharing(state)) await stopTracking()
      return
    }
    update({ phase: 'sharing' })
  } catch {
    if (mine === run) await stopTrip('error')
  }
}

/** Arrête le partage : derniers points envoyés, puis fin du voyage. */
export async function stopTrip(phase: TripPhase = 'ended'): Promise<void> {
  run++
  const current = session
  const points = buffer.slice(0, MAX_BATCH)
  session = null
  buffer = []
  update({ phase, pending: 0, offline: false })
  await stopTracking()
  if (!current) return
  if (points.length) await post(`/trips/${current.id}/positions`, { points }, current.token).catch(() => {})
  await post(`/trips/${current.id}/end`, {}, current.token).catch(() => {})
}

/** À l'ouverture : coupe un suivi resté actif si l'app a été tuée pendant un partage. */
export async function cleanupTrip(): Promise<void> {
  if (!isSharing(state)) await stopTracking()
}

export function useTrip(): TripState {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, getTrip)
}
