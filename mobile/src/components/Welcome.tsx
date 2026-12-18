import Ionicons from '@expo/vector-icons/Ionicons'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cityAt } from '@/lib/cities'
import { useLocation } from '@/lib/location'
import { MY_POSITION } from '@/lib/search'
import { setState } from '@/lib/store'
import { colors, space } from './theme'
import { Button, Muted, ui, type IconName } from './ui'

const REASONS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'navigate', title: 'Partir de là où vous êtes', text: 'Les lignes qui passent à côté, sans rien taper.' },
  { icon: 'time', title: 'Les bus près de vous', text: 'Les prochains passages estimés aux arrêts proches.' },
  {
    icon: 'radio',
    title: 'Montrer votre bus en direct',
    text:
      'Seulement si vous appuyez sur « Je suis dans ce bus ». C’est anonyme' +
      (Platform.OS === 'android' ? ', et ça continue écran éteint jusqu’à ce que vous arrêtiez.' : ', et vous arrêtez quand vous voulez.'),
  },
]

/** Première ouverture : on explique à quoi sert la position, puis le téléphone demande l'autorisation. */
export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { status, request } = useLocation()

  const share = async () => {
    const position = await request()
    const city = position && cityAt(position)
    // Refusée ou introuvable : l'app s'ouvre quand même, la position se redemande là où elle sert
    setState({
      welcomed: true,
      ...(position && city ? { from: { name: MY_POSITION, ...position }, city: city.slug } : {}),
    })
  }

  return (
    <View style={[ui.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 8 }}>
          <Text style={styles.title}>Bienvenue sur QuelBus</Text>
          <Muted style={styles.lead}>Partagez votre position pour trouver votre bus plus vite.</Muted>
        </View>
        {REASONS.map(({ icon, title, text }) => (
          <View key={title} style={styles.reason}>
            <Ionicons name={icon} size={24} color={colors.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.reasonTitle}>{title}</Text>
              <Muted>{text}</Muted>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.actions}>
        <Button
          label={status === 'locating' ? 'Localisation…' : 'Partager ma position'}
          icon="locate"
          loading={status === 'locating'}
          onPress={() => void share()}
        />
        <Button label="Plus tard" variant="ghost" onPress={() => setState({ welcomed: true })} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: space * 1.5, gap: 24 },
  title: { fontSize: 32, fontWeight: '800', color: colors.ink, letterSpacing: -0.8 },
  lead: { fontSize: 17, lineHeight: 24 },
  reason: { flexDirection: 'row', gap: 16 },
  reasonTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  actions: { padding: space * 1.5, paddingTop: space, gap: 10 },
})
