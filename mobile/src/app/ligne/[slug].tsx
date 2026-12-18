import { useQuery } from '@tanstack/react-query'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Chip from '@/components/Chip'
import LineBadge from '@/components/LineBadge'
import LineMap from '@/components/LineMap'
import MapSheet, { type Snap } from '@/components/MapSheet'
import { FareInfo, ServiceLine } from '@/components/ServiceInfo'
import { Pin } from '@/components/Stops'
import { colors, rideColors } from '@/components/theme'
import TripShare from '@/components/TripShare'
import { Card, ErrorView, FieldLabel, Loading, Muted, SectionTitle, ui } from '@/components/ui'
import { fetchLine } from '@/lib/api'
import { DAY_LABELS, hourLabel } from '@/lib/fares'
import { ApiError } from '@/lib/http'
import { canShareLive, seenLabel, useLiveBuses } from '@/lib/live'
import { useLocation } from '@/lib/location'
import { lineTitle, plural, TYPE_LABELS } from '@/lib/search'
import { useTrip } from '@/lib/trips'

const toNumber = (value: string | undefined) => (value && /^\d+$/.test(value) ? Number(value) : undefined)

export default function LineScreen() {
  const params = useLocalSearchParams<{ slug: string; sens?: string; montee?: string; descente?: string }>()
  const boardId = toNumber(params.montee)
  const alightId = toNumber(params.descente)
  const [chosenId, setDirectionId] = useState(toNumber(params.sens))
  const trip = useTrip()
  const [snap, setSnap] = useState<Snap>('half')
  const live = useLiveBuses(params.slug)
  const { position } = useLocation({ auto: true })

  const line = useQuery({
    queryKey: ['line', params.slug],
    queryFn: ({ signal }) => fetchLine(params.slug, signal),
  })

  if (line.isPending) return <Loading />
  if (line.isError) {
    const notFound = line.error instanceof ApiError && line.error.status === 404
    return (
      <ErrorView
        message={notFound ? 'Cette ligne n’existe plus.' : line.error instanceof ApiError ? line.error.message : 'Chargement impossible.'}
        onRetry={notFound ? undefined : () => line.refetch()}
      />
    )
  }

  const data = line.data
  // Sens déduit du partage en cours, tant que l'usager n'en choisit pas un autre
  const directionId = chosenId ?? (trip.line?.id === data.id ? (trip.directionId ?? undefined) : undefined)
  const direction = data.directions.find((d) => d.id === directionId) ?? data.directions[0]
  // Les arrêts mis en avant n'ont de sens que dans le sens d'où vient la recherche
  const fromSearch = direction && direction.id === toNumber(params.sens)
  const board = fromSearch ? boardId : undefined
  const alight = fromSearch ? alightId : undefined

  const buses = live.buses.filter((bus) => bus.direction_id === direction?.id)

  const details = (
    <>
      <View style={styles.head}>
        <LineBadge refNumber={data.ref} type={data.type} size="lg" />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name}>{data.name}</Text>
          <Muted>
            {TYPE_LABELS[data.type]}
            {data.operator ? ` · ${data.operator}` : ''}
            {data.city ? ` · ${data.city.name}` : ''}
          </Muted>
          <FareInfo fare={data.fare} accepts_student_card={data.accepts_student_card} />
        </View>
      </View>

      {data.directions.length > 1 && (
        <>
          <FieldLabel>Sens</FieldLabel>
          <View style={styles.chips}>
            {data.directions.map((d) => (
              <Chip key={d.id} label={d.name} selected={d.id === direction?.id} onPress={() => setDirectionId(d.id)} />
            ))}
          </View>
        </>
      )}

      {direction ? (
        <>
          {buses.map((bus) => (
            <View key={bus.id} style={styles.bus}>
              <View style={styles.busDot} />
              <Text style={[ui.text, { flex: 1 }]}>
                {bus.last_stop ? `Passé à ${bus.last_stop.name}` : 'Au départ'} {seenLabel(bus.seen_seconds_ago)}
                {bus.next_stop ? ` · prochain arrêt : ${bus.next_stop.name}` : ''}
              </Text>
            </View>
          ))}

          {direction.stops.length > 1 && canShareLive(data.type) && (
            <TripShare
              line={{ id: data.id, slug: data.slug, title: lineTitle(data) }}
              // Sens imposé seulement si l'usager vient d'une recherche ; sinon le serveur le déduit
              directionId={board && alight ? direction.id : undefined}
            />
          )}

          <ServiceLine schedules={direction.schedules} />
          {direction.is_partial && (
            <Text style={styles.note}>Seuls les terminus sont connus : les arrêts intermédiaires restent à relever.</Text>
          )}

          {direction.schedules.length > 0 && (
            <Card>
              <FieldLabel>Départs du terminus</FieldLabel>
              {direction.schedules.map((s) => (
                <View key={s.day_type} style={styles.schedule}>
                  <Text style={ui.text}>{DAY_LABELS[s.day_type]}</Text>
                  <Text style={ui.strong}>
                    {hourLabel(s.first_departure)} – {hourLabel(s.last_departure)}
                  </Text>
                </View>
              ))}
            </Card>
          )}

          <SectionTitle>{plural(direction.stops.length, 'arrêt')}</SectionTitle>
          <Card style={{ paddingVertical: 8, gap: 0 }}>
            {direction.stops.map((stop, i) => {
              const kind = stop.id === board ? 'board' : stop.id === alight ? 'alight' : null
              return (
                <Pressable
                  key={`${stop.id}-${i}`}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/arret/[slug]', params: { slug: stop.slug } })}
                  style={({ pressed }) => [styles.stop, pressed && { opacity: 0.6 }]}
                >
                  {kind ? <Pin kind={kind} /> : <View style={[styles.stopDot, { borderColor: rideColors[data.type] }]} />}
                  <Text style={[styles.stopName, kind && ui.strong]} numberOfLines={2}>
                    {stop.name}
                  </Text>
                  {kind && <Text style={styles.stopTag}>{kind === 'board' ? 'Montée' : 'Descente'}</Text>}
                </Pressable>
              )
            })}
          </Card>
        </>
      ) : (
        <Muted>Aucun sens relevé pour cette ligne.</Muted>
      )}
    </>
  )

  return (
    <>
      <Stack.Screen options={{ title: lineTitle(data) }} />
      {direction && direction.stops.length > 0 ? (
        <MapSheet
          snap={snap}
          onSnap={setSnap}
          map={(bottomInset) => (
            <LineMap
              // Nouvelle carte à chaque sens : elle se recadre sur son tracé
              key={direction.id}
              geometry={direction.geometry}
              stops={direction.stops}
              color={rideColors[data.type]}
              boardId={board}
              alightId={alight}
              user={position}
              buses={buses}
              line={data}
              bottomInset={bottomInset}
            />
          )}
        >
          {details}
        </MapSheet>
      ) : (
        <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
          {details}
        </ScrollView>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  name: { fontSize: 20, fontWeight: '800', color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bus: { flexDirection: 'row', gap: 10 },
  busDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6, backgroundColor: colors.success },
  note: { color: colors.accentInk, fontSize: 14, lineHeight: 20 },
  schedule: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  stopDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, backgroundColor: '#fff', marginHorizontal: 1 },
  stopName: { flex: 1, fontSize: 15, color: colors.ink },
  stopTag: { fontSize: 12, fontWeight: '800', color: colors.accentInk, textTransform: 'uppercase' },
})
