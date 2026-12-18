import { describe, expect, it, jest } from '@jest/globals'
import type { LiveBus } from '../api'
import { canShareLive, freshBuses, seenLabel } from '../live'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const bus = (id: string, seen: number) => ({ id, seen_seconds_ago: seen }) as LiveBus

describe('bus en direct', () => {
  it('retire les positions devenues trop anciennes', () => {
    const buses = freshBuses([bus('a', 20), bus('b', 170)], 30)
    expect(buses.map((b) => [b.id, b.seen_seconds_ago])).toEqual([['a', 50]])
  })

  it('ne propose le partage que pour les bus', () => {
    expect(canShareLive('sotra')).toBe(true)
    expect(canShareLive('gbaka')).toBe(false)
    expect(canShareLive('woro-woro')).toBe(false)
  })

  it('écrit l’âge d’une position', () => {
    expect(seenLabel(2)).toBe('il y a 5 s')
    expect(seenLabel(130)).toBe('il y a 2 min')
  })
})
