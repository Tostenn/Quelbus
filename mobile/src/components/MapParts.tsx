import Ionicons from '@expo/vector-icons/Ionicons'
import { Marker } from '@maplibre/maplibre-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { LineType, LiveBus } from '@/lib/api'
import { colors, typeColors } from './theme'
import type { IconName } from './ui'

type BusMarkerProps = {
  bus: LiveBus
  /** Numéro et type de la ligne, quand le bus ne les porte pas (carte d'une seule ligne) */
  line?: { ref: string | null; type: LineType }
  selected?: boolean
  onPress?: () => void
}

/** Un bus en direct : numéro de ligne dans une pastille, centrée sur sa position. */
export function BusMarker({ bus, line = bus.line, selected = false, onPress }: BusMarkerProps) {
  const type = line?.type ?? 'sotra'
  return (
    <Marker id={bus.id} lngLat={[bus.lng, bus.lat]} onPress={onPress}>
      <View
        collapsable={false}
        accessibilityLabel={`Bus en direct${line?.ref ? `, ligne ${line.ref}` : ''}`}
        style={[styles.bus, { backgroundColor: selected ? colors.accent : typeColors[type] }, selected && styles.busSelected]}
      >
        <Ionicons name="bus" size={16} color="#fff" />
        {line?.ref && <Text style={styles.busRef}>{line.ref}</Text>}
      </View>
    </Marker>
  )
}

/** Position de l'usager. */
export function UserMarker({ lat, lng }: { lat: number; lng: number }) {
  return (
    <Marker id="moi" lngLat={[lng, lat]}>
      <View collapsable={false} accessibilityLabel="Votre position" style={styles.user} />
    </Marker>
  )
}

/** Bouton rond posé sur la carte. */
export function MapTool({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={icon} size={22} color={colors.ink} />
    </Pressable>
  )
}

export const mapStyles = StyleSheet.create({
  tools: { position: 'absolute', top: 12, right: 12, gap: 10 },
})

const styles = StyleSheet.create({
  bus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    minWidth: 34,
    paddingHorizontal: 9,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#fff',
  },
  busSelected: { height: 42, borderRadius: 21, paddingHorizontal: 12 },
  busRef: { color: '#fff', fontWeight: '800', fontSize: 14 },
  user: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#fff', backgroundColor: '#2f6fd6' },
  tool: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
})
