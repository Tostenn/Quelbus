import * as Location from 'expo-location'
import { useCallback, useEffect, useState } from 'react'
import type { Place } from './api'
import { MY_POSITION } from './search'

export type Position = { lat: number; lng: number; accuracy: number }

export type LocationStatus = 'idle' | 'locating' | 'denied' | 'unavailable'

/** Au-delà, la recherche peut rater des arrêts (marche de 300 m par défaut) */
export const ROUGH_M = 150
const GPS_TIMEOUT_MS = 10000
const REUSE_MS = 30000

const toPosition = ({ coords }: Location.LocationObject): Position => ({
  lat: coords.latitude,
  lng: coords.longitude,
  accuracy: Math.round(coords.accuracy ?? 0),
})

/** Dernière mesure précise, réutilisée quelques secondes d'un écran à l'autre */
let recent: { position: Position; at: number } | null = null

/**
 * Position précise, comme sur le site : une erreur de 150 m suffit à perdre des lignes.
 * Si le GPS ne répond pas à temps (intérieur d'un bâtiment), la dernière position connue sert de secours.
 */
async function precisePosition(): Promise<Position> {
  if (recent && Date.now() - recent.at < REUSE_MS) return recent.position
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), GPS_TIMEOUT_MS))
  const fresh = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null),
    timeout,
  ])
  const found = fresh ?? (await Location.getLastKnownPositionAsync({ maxAge: 120000 }))
  if (!found) throw new Error('Position introuvable')
  const position = toPosition(found)
  if (fresh && position.accuracy <= ROUGH_M / 2) recent = { position, at: Date.now() }
  return position
}

/** Lieu « Ma position », avec sa précision. */
export const myPlace = (position: Position): Place => ({ name: MY_POSITION, ...position })

/** Précision à signaler : position floue (souvent « position approximative » choisie dans Android). */
export const isRough = (place: Place | null) => place?.name === MY_POSITION && (place.accuracy ?? 0) > ROUGH_M

/**
 * Position du téléphone. `request()` demande l'autorisation si besoin ;
 * si elle est déjà accordée, la position arrive seule au montage (avec `auto`).
 */
export function useLocation({ auto = false } = {}) {
  const [position, setPosition] = useState<Position | null>(null)
  const [status, setStatus] = useState<LocationStatus>('idle')

  const request = useCallback(async (): Promise<Position | null> => {
    setStatus('locating')
    try {
      const { status: permission } = await Location.requestForegroundPermissionsAsync()
      if (permission !== 'granted') {
        setStatus('denied')
        return null
      }
      const found = await precisePosition()
      setPosition(found)
      setStatus('idle')
      return found
    } catch {
      // GPS coupé, délai dépassé…
      setStatus('unavailable')
      return null
    }
  }, [])

  useEffect(() => {
    if (!auto) return
    let cancelled = false
    Location.getForegroundPermissionsAsync()
      .then(async ({ granted }) => {
        if (!granted || cancelled) return
        // Dernière position connue tout de suite, puis la mesure précise
        const last = await Location.getLastKnownPositionAsync({ maxAge: 60000, requiredAccuracy: ROUGH_M })
        if (cancelled) return
        if (last) setPosition(toPosition(last))
        await request()
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [auto, request])

  return { position, status, request }
}

export const locationMessage: Record<LocationStatus, string | null> = {
  idle: null,
  locating: null,
  denied: 'Localisation refusée. Autorisez-la dans les réglages du téléphone pour QuelBus.',
  unavailable: 'Position introuvable. Vérifiez que la localisation (GPS) est activée.',
}
