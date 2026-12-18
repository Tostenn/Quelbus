import { useQuery } from '@tanstack/react-query'
import { useIsFocused } from 'expo-router'
import { useEffect, useState } from 'react'
import { fetchLive, type LineType, type LiveBus } from './api'

/** Au-delà, une position n'est plus « en direct » (comme côté API) */
export const FRESH_SECONDS = 180
const POLL_MS = 15000

/** « Je suis dans ce bus » n'a de sens que pour un bus : pas de trajet suivi pour les gbakas et wôrô-wôrôs. */
export const canShareLive = (type: LineType) => type !== 'gbaka' && type !== 'woro-woro'

/** Bus en direct (d'une ligne, ou tous), rafraîchis tant que l'écran est affiché. */
export function useLiveBuses(slug?: string, enabled = true) {
  const focused = useIsFocused()
  const query = useQuery({
    queryKey: ['live', slug ?? 'tous'],
    queryFn: ({ signal }) => fetchLive(slug, signal),
    enabled: enabled && focused,
    refetchInterval: POLL_MS,
    staleTime: 0,
  })
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!focused) return
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [focused])

  // L'âge vient du serveur, puis avance avec le téléphone : une horloge mal réglée ne fausse rien
  const elapsed = Math.max(0, (now - query.dataUpdatedAt) / 1000)
  return {
    buses: freshBuses(query.data ?? [], elapsed),
    loaded: query.isSuccess,
    failed: query.isError,
  }
}

/** Fait vieillir les positions reçues il y a `elapsed` secondes, et retire les trop anciennes. */
export function freshBuses(buses: LiveBus[], elapsed: number): LiveBus[] {
  return buses
    .map((bus) => ({ ...bus, seen_seconds_ago: bus.seen_seconds_ago + elapsed }))
    .filter((bus) => bus.seen_seconds_ago <= FRESH_SECONDS)
}

/** « il y a 30 s », « il y a 2 min » */
export function seenLabel(seconds: number): string {
  return seconds < 60 ? `il y a ${Math.max(5, Math.round(seconds / 5) * 5)} s` : `il y a ${Math.round(seconds / 60)} min`
}
