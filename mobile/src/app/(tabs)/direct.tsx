import Ionicons from '@expo/vector-icons/Ionicons'
import { Camera, Map as MapView, type CameraRef } from '@maplibre/maplibre-react-native'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import Chip from '@/components/Chip'
import LineBadge from '@/components/LineBadge'
import { BusMarker, mapStyles, MapTool, UserMarker } from '@/components/MapParts'
import MapSheet, { type Snap } from '@/components/MapSheet'
import { openLine } from '@/components/ResultCard'
import { colors, radius } from '@/components/theme'
import { TripStatus } from '@/components/TripShare'
import { Button, FieldLabel, Muted, ui } from '@/components/ui'
import { fetchLines, type LiveBus } from '@/lib/api'
import { CITIES, cityAt, type City } from '@/lib/cities'
import { MAP_STYLE_URL } from '@/lib/config'
import { boundsOf } from '@/lib/geo'
import { seenLabel, useLiveBuses } from '@/lib/live'
import { locationMessage, useLocation } from '@/lib/location'
import { normalize, plural } from '@/lib/search'
import { setState, useCity } from '@/lib/store'
import { isSharing, useTrip } from '@/lib/trips'

type Bounds = [number, number, number, number]

/** Emprise d'une ville, dans l'ordre de la carte : ouest, sud, est, nord. */
const cityBounds = ({ bounds: [s, w, n, e] }: City): Bounds => [w, s, e, n]

const busText = (bus: LiveBus) =>
  normalize(
    [bus.line?.ref, bus.line?.name, bus.direction?.destination, bus.direction?.name, bus.last_stop?.name, bus.next_stop?.name]
      .filter(Boolean)
      .join(' '),
  )

export default function LiveScreen() {
  const saved = useCity()
  const { buses, loaded, failed } = useLiveBuses()
  const { position, status, request } = useLocation({ auto: true })
  const sharing = isSharing(useTrip())
  const [everywhere, setEverywhere] = useState(false)
  const [text, setText] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [snap, setSnap] = useState<Snap>('half')
  const camera = useRef<CameraRef>(null)
  const [inset, setInset] = useState(0)

  const city = everywhere ? null : saved
  const words = normalize(text).split(/\s+/).filter(Boolean)
  const lines = useQuery({
    queryKey: ['lines', saved.slug],
    queryFn: ({ signal }) => fetchLines(saved.slug, signal),
    enabled: words.length > 0,
  })

  const inCity = city ? buses.filter((bus) => (bus.line?.city ?? 'abidjan') === city.slug) : buses
  const shown = inCity
    .filter((bus) => words.every((w) => busText(bus).includes(w)))
    .sort((a, b) => (a.line?.ref ?? '').localeCompare(b.line?.ref ?? '', 'fr', { numeric: true }))
  const liveLines = new Set(buses.map((bus) => bus.line?.id))
  const otherLines = words.length
    ? (lines.data ?? [])
        .filter((l) => !liveLines.has(l.id) && words.every((w) => normalize(`${l.ref ?? ''} ${l.name}`).includes(w)))
        .slice(0, 5)
    : []
  const selected = buses.find((bus) => bus.id === selectedId) ?? null

  const padding = () => ({ top: 40, right: 40, bottom: inset + 24, left: 40 })
  const showBounds = (bounds: Bounds) => camera.current?.fitBounds(bounds, { padding: padding(), duration: 600 })
  const showPoint = (lat: number, lng: number, zoom: number) =>
    camera.current?.flyTo({ center: [lng, lat], zoom, padding: padding(), duration: 600 })

  const pickCity = (next: City | null) => {
    setSelectedId(null)
    setEverywhere(next === null)
    if (next) {
      setState({ city: next.slug })
      showBounds(cityBounds(next))
      return
    }
    const bounds = boundsOf(CITIES.flatMap(({ bounds: [s, w, n, e] }): [number, number][] => [[w, s], [e, n]]))
    if (bounds) showBounds(bounds)
  }

  const pickBus = (bus: LiveBus) => {
    setSelectedId(bus.id)
    setSnap('half')
    showPoint(bus.lat, bus.lng, 15)
  }

  const locate = async () => {
    const here = await request()
    if (!here) {
      setSnap('half') // le message d'erreur est dans le panneau
      return
    }
    showPoint(here.lat, here.lng, 14.5)
    const where = cityAt(here)
    if (where) {
      setEverywhere(false)
      setState({ city: where.slug })
    }
  }

  return (
    <MapSheet
      snap={snap}
      onSnap={setSnap}
      onInset={setInset}
      map={(bottomInset) => (
        <View style={StyleSheet.absoluteFill}>
          <MapView
            style={StyleSheet.absoluteFill}
            mapStyle={MAP_STYLE_URL}
            touchPitch={false}
            touchRotate={false}
            compass={false}
            logo={false}
            attributionPosition={{ top: 12, left: 12 }}
            onPress={() => setSelectedId(null)}
          >
            <Camera
              ref={camera}
              initialViewState={{
                bounds: cityBounds(saved),
                padding: { top: 40, right: 24, bottom: bottomInset + 24, left: 24 },
              }}
            />
            {position && <UserMarker lat={position.lat} lng={position.lng} />}
            {inCity.map((bus) => (
              <BusMarker key={bus.id} bus={bus} selected={bus.id === selectedId} onPress={() => pickBus(bus)} />
            ))}
          </MapView>
          <View style={mapStyles.tools}>
            <MapTool icon="locate" label="Me localiser" onPress={() => void locate()} />
          </View>
        </View>
      )}
    >
      {selected ? (
        <BusDetail bus={selected} onClose={() => setSelectedId(null)} />
      ) : (
        <>
          <TripStatus showLine />
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={text}
              onChangeText={setText}
              onFocus={() => setSnap('full')}
              placeholder="Ligne, terminus ou arrêt"
              placeholderTextColor={colors.faint}
              accessibilityLabel="Chercher un bus en direct"
              autoCorrect={false}
              style={styles.input}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip label="Partout" selected={everywhere} onPress={() => pickCity(null)} />
            {CITIES.map((c) => (
              <Chip key={c.slug} label={c.name} selected={city?.slug === c.slug} onPress={() => pickCity(c)} />
            ))}
          </ScrollView>
          {locationMessage[status] && <Text style={{ color: colors.danger }}>{locationMessage[status]}</Text>}

          <View style={ui.row}>
            <View style={[styles.dot, { backgroundColor: inCity.length ? colors.success : colors.faint }]} />
            <Text style={[ui.strong, { flex: 1 }]} accessibilityLiveRegion="polite">
              {failed && !loaded
                ? 'Impossible de charger les bus en direct. Nouvel essai dans un instant.'
                : !loaded
                  ? 'Recherche des bus en direct…'
                  : `${inCity.length ? inCity.length : 'Aucun'} bus en direct${city ? ` à ${city.name}` : ''}`}
            </Text>
          </View>

          {shown.map((bus) => (
            <Row
              key={bus.id}
              badge={<LineBadge refNumber={bus.line?.ref ?? null} type={bus.line?.type} size="sm" />}
              title={`Vers ${bus.direction?.destination ?? bus.direction?.name ?? ''}`}
              text={`${bus.last_stop ? `Passé à ${bus.last_stop.name}` : 'Au départ'} · ${seenLabel(bus.seen_seconds_ago)}`}
              onPress={() => pickBus(bus)}
            />
          ))}

          {otherLines.length > 0 && <FieldLabel>Pas de bus en direct sur ces lignes</FieldLabel>}
          {otherLines.map((line) => (
            <Row
              key={line.id}
              badge={<LineBadge refNumber={line.ref} type={line.type} size="sm" />}
              title={line.name}
              text="Voir les arrêts et les horaires"
              onPress={() => openLine(line.slug)}
            />
          ))}
          {words.length > 0 && loaded && !lines.isPending && shown.length + otherLines.length === 0 && (
            <Muted>Aucune ligne ne correspond à « {text.trim()} ».</Muted>
          )}

          {loaded && inCity.length === 0 && words.length === 0 && !sharing && (
            <Muted>
              Les bus apparaissent ici quand un voyageur à bord partage sa position. Plus on est nombreux, plus la carte
              se remplit.
            </Muted>
          )}
          {!sharing && words.length === 0 && (
            <Button label="Je suis dans un bus" icon="radio" onPress={() => router.push('/dans-le-bus')} />
          )}
        </>
      )}
    </MapSheet>
  )
}

function Row({ badge, title, text, onPress }: { badge: ReactNode; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSoft }]}
    >
      {badge}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={ui.strong} numberOfLines={2}>
          {title}
        </Text>
        <Muted>{text}</Muted>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  )
}

function BusDetail({ bus, onClose }: { bus: LiveBus; onClose: () => void }) {
  const { line } = bus
  return (
    <>
      <View style={[ui.row, { alignItems: 'flex-start' }]}>
        <LineBadge refNumber={line?.ref ?? null} type={line?.type} accent size="lg" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.detailTitle}>Vers {bus.direction?.destination ?? bus.direction?.name}</Text>
          <Muted>{line?.name}</Muted>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} hitSlop={12}>
          <Ionicons name="close" size={26} color={colors.ink} />
        </Pressable>
      </View>
      <View style={{ gap: 2 }}>
        <FieldLabel>Dernier arrêt</FieldLabel>
        <Text style={ui.text}>
          {bus.last_stop?.name ?? 'Au départ'} · {seenLabel(bus.seen_seconds_ago)}
        </Text>
      </View>
      {bus.next_stop && (
        <View style={{ gap: 2 }}>
          <FieldLabel>Prochain arrêt</FieldLabel>
          <Text style={ui.text}>{bus.next_stop.name}</Text>
        </View>
      )}
      <Muted>
        {bus.reporters > 1 ? `${plural(bus.reporters, 'voyageur')} partagent sa position` : 'Un voyageur partage sa position'}
      </Muted>
      {line && (
        <Button
          label="Voir la ligne et ses arrêts"
          icon="arrow-forward"
          onPress={() => openLine(line.slug, { direction: bus.direction_id })}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 48,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
})
