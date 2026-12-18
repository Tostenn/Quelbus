import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import * as Location from 'expo-location'
import { addPositions, getTrip, startTrip, stopTrip } from '../trips'

jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }))
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  hasServicesEnabledAsync: jest.fn(async () => true),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
}))

const LINE = { id: 7, slug: 'ligne-81', title: 'Ligne 81' }
const at = (t: number) =>
  [{ coords: { latitude: 5.35, longitude: -4.02, accuracy: 12.4 }, timestamp: t }] as Location.LocationObject[]
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

type Call = { path: string; body: { points?: { t: number }[]; line_id?: number }; token?: string }
let calls: Call[]
let reply: () => { ok: boolean; status: number; data: object }

beforeEach(() => {
  calls = []
  reply = () => ({ ok: true, status: 200, data: { status: 'active', accepted: 1, line_direction_id: null } })
  globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.replace('/api', '')
    const token = (init.headers as Record<string, string>)['X-Trip-Token']
    calls.push({ path, body: JSON.parse(init.body as string), token })
    const { ok, status, data } = path === '/trips' ? { ok: true, status: 201, data: { id: 'abc', token: 'secret' } } : reply()
    return { ok, status, json: async () => ({ data }) }
  }) as unknown as typeof fetch
})

afterEach(() => stopTrip())

describe('partage du bus', () => {
  it('crée le voyage, envoie les positions avec le jeton, puis le termine', async () => {
    await startTrip(LINE)
    expect(getTrip().phase).toBe('sharing')
    expect(calls[0]).toMatchObject({ path: '/trips', body: { line_id: 7, client: 'app' } })
    addPositions(at(1000))
    await settle()
    expect(calls[1]).toMatchObject({
      path: '/trips/abc/positions',
      token: 'secret',
      body: { points: [{ accuracy: 12, t: 1000 }] },
    })
    expect(getTrip().sent).toBe(1)
    await stopTrip()
    expect(calls.at(-1)!.path).toBe('/trips/abc/end')
  })

  it('garde les points quand le réseau coupe', async () => {
    reply = () => ({ ok: false, status: 500, data: {} })
    await startTrip(LINE)
    addPositions(at(1000))
    await settle()
    expect(getTrip()).toMatchObject({ phase: 'sharing', offline: true, pending: 1 })
    await stopTrip()
    expect(calls.filter((c) => c.path.endsWith('/positions')).at(-1)!.body.points).toHaveLength(1)
  })

  it('s’arrête quand la position ne suit pas la ligne', async () => {
    reply = () => ({ ok: true, status: 200, data: { status: 'off_route', accepted: 0, line_direction_id: null } })
    await startTrip(LINE)
    addPositions(at(1000))
    await settle()
    expect(getTrip().phase).toBe('off_route')
  })

  it('ne crée rien si la localisation est refusée', async () => {
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ granted: false } as never)
    await startTrip(LINE)
    expect(getTrip().phase).toBe('denied')
    expect(calls).toHaveLength(0)
  })
})
