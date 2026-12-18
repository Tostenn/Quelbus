import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { plural } from '@/lib/search'
import { isSharing, startTrip, stopTrip, useTrip, type TripLine, type TripPhase } from '@/lib/trips'
import { colors, radius } from './theme'
import { Button, Card, Muted, ui } from './ui'

const DONE: Partial<Record<TripPhase, { ok: boolean; text: string }>> = {
  ended: { ok: true, text: 'Partage terminé, merci ! Vos passages aux arrêts aideront les prochains voyageurs.' },
  timeout: { ok: true, text: 'Le partage s’est arrêté tout seul après 3 heures. Merci !' },
  off_route: { ok: false, text: 'Votre position ne suit pas cette ligne : le partage s’est arrêté. Êtes-vous dans le bon bus ?' },
  denied: { ok: false, text: 'Localisation refusée. Autorisez-la dans les réglages du téléphone pour montrer le bus.' },
  unavailable: { ok: false, text: 'La localisation (GPS) du téléphone est coupée. Activez-la puis réessayez.' },
  error: { ok: false, text: 'Le partage n’a pas pu démarrer. Vérifiez votre connexion et réessayez.' },
}

/** Partage en cours, avec le bouton pour l'arrêter. Ne montre rien sinon. */
export function TripStatus({ showLine = false }: { showLine?: boolean }) {
  const trip = useTrip()
  if (!isSharing(trip)) return null
  const text =
    trip.phase === 'starting'
      ? 'Démarrage du partage…'
      : !trip.directionId
        ? 'On repère le sens du bus dès qu’il roule.'
        : `${plural(trip.sent, 'position')} ${trip.sent > 1 ? 'envoyées' : 'envoyée'}.`
  return (
    <View style={styles.live} accessibilityLiveRegion="polite">
      <Ionicons name="radio" size={22} color="#fff" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.liveTitle}>
          {showLine && trip.line ? `${trip.line.title} en direct` : 'Vous montrez ce bus en direct'}
        </Text>
        <Text style={styles.liveText}>
          {text}
          {trip.offline && trip.pending > 0 ? ` Pas de réseau, ${trip.pending} en attente.` : ''}
        </Text>
      </View>
      <Pressable accessibilityRole="button" onPress={() => void stopTrip()} hitSlop={8} style={styles.stop}>
        <Text style={styles.stopText}>Arrêter</Text>
      </Pressable>
    </View>
  )
}

/** Sur la fiche d'une ligne : proposer de montrer ce bus, suivre le partage, dire comment il s'est fini. */
export default function TripShare({ line, directionId }: { line: TripLine; directionId?: number }) {
  const trip = useTrip()
  const here = trip.line?.id === line.id
  if (here && isSharing(trip)) return <TripStatus />
  const done = here ? DONE[trip.phase] : undefined

  return (
    <Card>
      {done && <Text style={{ color: done.ok ? colors.success : colors.danger, lineHeight: 20 }}>{done.text}</Text>}
      <Text style={ui.strong}>Vous êtes dans ce bus ?</Text>
      <Muted>
        Partagez sa position pour que les autres voient où il est. C’est anonyme, le sens est trouvé tout seul, et vous
        arrêtez quand vous voulez.
      </Muted>
      <Button label="Je suis dans ce bus" icon="radio" onPress={() => void startTrip(line, directionId)} />
    </Card>
  )
}

const styles = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius, backgroundColor: colors.ink },
  liveTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  liveText: { color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 18 },
  stop: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#fff' },
  stopText: { color: colors.ink, fontWeight: '800' },
})
