import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import LineBadge from '@/components/LineBadge'
import { colors, radius } from '@/components/theme'
import { Muted, ui } from '@/components/ui'
import { fetchLines, fetchLinesNear } from '@/lib/api'
import { canShareLive } from '@/lib/live'
import { useLocation } from '@/lib/location'
import { lineTitle, normalize, TYPE_LABELS } from '@/lib/search'
import { useCity } from '@/lib/store'
import { startTrip } from '@/lib/trips'

/** « Je suis dans un bus » : l'usager dit sur quelle ligne il est, et le partage démarre. */
export default function OnBoardScreen() {
  const city = useCity()
  const [text, setText] = useState('')
  const { position, status } = useLocation({ auto: true })
  const lineList = useQuery({ queryKey: ['lines', city.slug], queryFn: ({ signal }) => fetchLines(city.slug, signal) })
  const all = { ...lineList, data: lineList.data?.filter((l) => canShareLive(l.type)) }
  const near = useQuery({
    queryKey: ['lines-near', position?.lat.toFixed(3), position?.lng.toFixed(3)],
    queryFn: ({ signal }) => fetchLinesNear(position!.lat, position!.lng, signal),
    enabled: Boolean(position),
  })

  const query = normalize(text.trim())
  const found = useMemo(() => {
    if (!query) return null
    return (
      (lineList.data ?? [])
        .filter((l) => canShareLive(l.type) && normalize(`${l.ref ?? ''} ${l.name}`).includes(query))
        // Le numéro exact d'abord : « 8 » propose la ligne 8 avant la 81
        .sort((a, b) => Number(normalize(b.ref ?? '') === query) - Number(normalize(a.ref ?? '') === query))
    )
  }, [lineList.data, query])

  const nearBuses = near.data?.filter((l) => canShareLive(l.type)) ?? []
  const nearby = nearBuses.length ? nearBuses : null
  const searchingNear = !found && (status === 'locating' || near.isLoading)
  const lines = searchingNear ? [] : (found ?? nearby ?? all.data ?? [])
  const hint = searchingNear
    ? 'Recherche des lignes autour de vous…'
    : !found && nearby
      ? 'Lignes qui passent près de vous. Touchez la vôtre.'
      : all.isError
        ? 'La liste des lignes n’a pas pu être chargée. Vérifiez votre connexion.'
        : all.isPending
          ? 'Chargement des lignes…'
          : lines.length
            ? 'Touchez votre ligne.'
            : 'Aucune ligne ne correspond.'

  return (
    <View style={ui.screen}>
      <View style={styles.head}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Numéro ou nom de ligne"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Chercher votre ligne"
          autoCorrect={false}
          style={styles.input}
        />
        <Muted>{hint}</Muted>
      </View>
      <FlatList
        data={lines}
        keyExtractor={(l) => String(l.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Montre votre bus en direct sur cette ligne"
            onPress={() => {
              void startTrip({ id: item.id, slug: item.slug, title: lineTitle(item) })
              router.replace({ pathname: '/ligne/[slug]', params: { slug: item.slug } })
            }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSoft }]}
          >
            <LineBadge refNumber={item.ref} type={item.type} size="sm" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={ui.strong} numberOfLines={2}>
                {item.name}
              </Text>
              <Muted>{TYPE_LABELS[item.type]}</Muted>
            </View>
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  head: { padding: 16, paddingBottom: 4, gap: 10 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.ink,
  },
  list: { padding: 16, gap: 8, paddingBottom: 48 },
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
})
