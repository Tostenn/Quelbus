import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Animated, PanResponder, ScrollView, StyleSheet, View } from 'react-native'
import { colors, space } from './theme'

export type Snap = 'peek' | 'half' | 'full'

const SNAPS: Snap[] = ['peek', 'half', 'full']
const next: Record<Snap, Snap> = { peek: 'half', half: 'full', full: 'peek' }

/** Hauteurs du panneau selon la place disponible (comme la page « En direct » du site). */
function snapHeight(snap: Snap, available: number): number {
  if (snap === 'peek') return Math.min(196, available * 0.4)
  if (snap === 'half') return Math.min(available * 0.55, 480)
  return available - 56
}

type Props = {
  snap: Snap
  onSnap: (snap: Snap) => void
  /** Carte plein écran. `bottomInset` : hauteur cachée par le panneau, pour cadrer au-dessus. */
  map: (bottomInset: number) => ReactNode
  /** Prévenu quand la hauteur cachée change (recadrages demandés ensuite) */
  onInset?: (bottomInset: number) => void
  children: ReactNode
}

/** Carte plein écran, avec un panneau qui se glisse depuis le bas. */
export default function MapSheet({ snap, onSnap, map, onInset, children }: Props) {
  const [available, setAvailable] = useState(0)
  const [translate] = useState(() => new Animated.Value(0))
  const full = snapHeight('full', available)
  const hidden = full - snapHeight(snap, available)
  const inset = Math.min(snapHeight(snap, available), snapHeight('half', available))

  useEffect(() => {
    onInset?.(inset)
  }, [onInset, inset])

  useEffect(() => {
    Animated.spring(translate, { toValue: hidden, useNativeDriver: true, bounciness: 0, speed: 16 }).start()
  }, [translate, hidden])

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, { dy }) => translate.setValue(Math.max(0, Math.min(full - 120, hidden + dy))),
        onPanResponderRelease: (_, { dy, vy }) => {
          // Simple appui sur la poignée : hauteur suivante
          if (Math.abs(dy) < 4) {
            onSnap(next[snap])
            return
          }
          // Un geste vif va plus loin que le doigt
          const height = full - hidden - dy - vy * 120
          const nearest = SNAPS.reduce((a, b) =>
            Math.abs(snapHeight(a, available) - height) <= Math.abs(snapHeight(b, available) - height) ? a : b,
          )
          if (nearest === snap) {
            Animated.spring(translate, { toValue: hidden, useNativeDriver: true, bounciness: 0, speed: 16 }).start()
          } else {
            onSnap(nearest)
          }
        },
        onPanResponderTerminate: () => translate.setValue(hidden),
      }),
    [translate, full, hidden, available, snap, onSnap],
  )

  return (
    <View style={styles.page} onLayout={(e) => setAvailable(e.nativeEvent.layout.height)}>
      {available > 0 && (
        <>
          {map(inset)}
          <Animated.View style={[styles.sheet, { height: full, transform: [{ translateY: translate }] }]}>
            <View
              {...pan.panHandlers}
              accessible
              accessibilityRole="button"
              accessibilityLabel={snap === 'full' ? 'Réduire le panneau' : 'Agrandir le panneau'}
              onAccessibilityTap={() => onSnap(next[snap])}
              style={styles.grip}
            >
              <View style={styles.handle} />
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              // Le bas du panneau dépasse de l'écran : on ajoute de quoi faire défiler jusqu'au bout
              contentContainerStyle={[styles.content, { paddingBottom: hidden + space * 2 }]}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, overflow: 'hidden', backgroundColor: colors.surfaceSoft },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
  },
  grip: { height: 32, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  content: { paddingHorizontal: space, gap: 12 },
})
