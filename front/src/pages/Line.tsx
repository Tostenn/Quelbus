import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowsLeftRight, Crosshair, MapTrifold, NavigationArrow } from '@phosphor-icons/react'
import ArrivalDialog from '../components/ArrivalDialog'
import FareInfo from '../components/FareInfo'
import JsonLd from '../components/JsonLd'
import LineBadge from '../components/LineBadge'
import LineForecast from '../components/LineForecast'
import LoadError from '../components/LoadError'
import MeetingShare from '../components/MeetingShare'
import NotFound from '../components/NotFound'
import ReportForm from '../components/ReportForm'
import ServiceHours from '../components/ServiceHours'
import TripShare from '../components/TripShare'
import type { LineDetail } from '../lib/api'
import { inCity } from '../lib/cities'
import { distance } from '../lib/geo'
import { lastDestination, wasShared } from '../lib/meeting'
import { lineTitle, TYPE_LABELS } from '../lib/search'
import { breadcrumb } from '../lib/seo'
import { useApi } from '../lib/useApi'
import { useLiveLocation } from '../lib/useLiveLocation'
import { canShareLive, seenLabel, useLiveBuses } from '../lib/trips'
import { usePageMeta } from '../lib/usePageMeta'

const LineMap = lazy(() => import('../components/LineMap'))
const NO_GEOMETRY: [number, number][][] = []
const ARRIVAL_RADIUS = 80

export default function Line() {
  const { slug = '' } = useParams()
  const [query, setQuery] = useSearchParams()
  const { data: line, error, notFound, loading, retry } = useApi<LineDetail>(`/lines/${encodeURIComponent(slug)}`)

  const direction = line?.directions.find((d) => String(d.id) === query.get('sens')) ?? line?.directions[0]
  const stops = direction?.stops ?? []
  const partial = direction?.is_partial ?? false

  // Bus en direct sur ce sens, et partage de position par l'usager à bord
  // Démarre tout de suite si l'usager vient de dire « je suis dans ce bus » (voir OnBoardOffer)
  const location = useLocation()
  const navigate = useNavigate()
  const asked = (location.state as { share?: boolean } | null)?.share === true
  const [sharing, setSharing] = useState(asked)
  // Demande consommée : recharger la page ou y revenir ne relance pas le partage
  useEffect(() => {
    if (asked) navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null })
  }, [asked, navigate, location.pathname, location.search])
  const live = useLiveBuses(slug, line?.id, stops.length > 1)
  const buses = useMemo(() => live.filter((b) => b.direction_id === direction?.id), [live, direction?.id])
  const busPins = useMemo(
    () =>
      buses.map((b) => ({
        lat: b.lat,
        lng: b.lng,
        label: `Bus ${b.last_stop ? `passé à ${b.last_stop.name}` : 'au départ'} ${seenLabel(b.seen_seconds_ago)}`,
      })),
    [buses],
  )

  usePageMeta(
    line ? `${lineTitle(line)} : ${line.name}, tous les arrêts | QuelBus` : 'Ligne de bus | QuelBus',
    line && direction
      ? partial
        ? `${lineTitle(line)} (${TYPE_LABELS[line.type]}) ${inCity(line.city?.slug)}, ${direction.name}. Arrêts en cours de relevé.`
        : `${lineTitle(line)} (${TYPE_LABELS[line.type]}) ${inCity(line.city?.slug)}, ${direction.name} : ${stops.length} arrêts, de ${stops
            .slice(0, 4)
            .map((s) => s.name)
            .join(', ')}… jusqu’à ${stops.at(-1)?.name}.`
      : undefined,
  )

  // Venant d'une recherche : montée et descente mises en évidence
  const board = stops.findIndex((s) => String(s.id) === query.get('montee'))
  const alight = stops.findIndex((s) => String(s.id) === query.get('descente'))
  const trip = board >= 0 && alight > board

  // Position transmise par la recherche, puis suivie en direct
  const [startLat, startLng] = (query.get('ici') ?? '').split(',').map(Number)
  const hasStart = query.has('ici') && Number.isFinite(startLat) && Number.isFinite(startLng)
  const [tracking, setTracking] = useState(hasStart)
  const { position, denied } = useLiveLocation(tracking && board >= 0)
  const userLat = position?.lat ?? (hasStart ? startLat : undefined)
  const userLng = position?.lng ?? (hasStart ? startLng : undefined)

  let current = -1
  let currentDistance = Infinity
  if (position) {
    stops.forEach((s, i) => {
      const d = distance(position.lat, position.lng, s.lat, s.lng)
      if (d < currentDistance) [current, currentDistance] = [i, d]
    })
  }
  const onBoard = trip && current > board && current <= alight
  const toAlight = position && trip ? distance(position.lat, position.lng, stops[alight].lat, stops[alight].lng) : Infinity
  const toBoard = position && board >= 0 ? distance(position.lat, position.lng, stops[board].lat, stops[board].lng) : Infinity
  const arrived = toAlight < ARRIVAL_RADIUS

  const [dismissed, setDismissed] = useState(false)

  // Partage du rendez-vous, s'il n'a pas été fait sur la page de résultats.
  // Lu une fois : le bloc reste affiché après le clic, le temps d'envoyer.
  const [savedDestination] = useState(lastDestination)
  const alightStop = trip ? stops[alight] : null
  // La destination cherchée, si elle correspond bien à cette descente ; sinon l'arrêt lui-même
  const meetingPoint =
    alightStop &&
    (savedDestination && distance(savedDestination.lat, savedDestination.lng, alightStop.lat, alightStop.lng) < 1500
      ? savedDestination
      : { name: alightStop.name, lat: alightStop.lat, lng: alightStop.lng })
  const showShare = meetingPoint !== null && !wasShared(meetingPoint)

  // La liste suit l'arrêt en cours
  const lastScrolled = useRef(-1)
  useEffect(() => {
    if (!tracking || current < 0 || current === lastScrolled.current) return
    lastScrolled.current = current
    // scroll-margin-top (CSS) garde l'arrêt sous la carte collée en haut
    document.getElementById(`arret-${current}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [tracking, current])

  if (notFound) return <NotFound what="Cette ligne" />

  return (
    <section className="section page-section">
      <div className="container">
        <p className="breadcrumb">
          <Link to="/lignes">Lignes</Link> / {line ? lineTitle(line) : '…'}
        </p>

        {loading && <p className="muted">Chargement de la ligne…</p>}
        {error && <LoadError message={error} onRetry={retry} />}

        {line && direction && (
          <div className={`line-layout${tracking ? ' is-tracking' : ''}`}>
            <JsonLd
              data={breadcrumb([
                { name: 'Lignes', path: '/lignes' },
                { name: `${lineTitle(line)} : ${line.name}`, path: `/lignes/${line.slug}` },
              ])}
            />
            <div className="line-head">
              <header className="line-header">
                <LineBadge refNumber={line.ref} type={line.type} accent size="lg" />
                <div>
                  <h1 className="line-title">{direction.name}</h1>
                  <p className="muted">
                    {TYPE_LABELS[line.type]}
                    {line.category && line.type !== 'sotra' ? ` · ${line.category}` : ''}
                    {line.city && line.city.slug !== 'abidjan' ? ` · ${line.city.name}` : ''}
                    {partial ? ' · terminus seulement' : ` · ${stops.length} arrêts`}
                    {direction.is_loop ? ' · boucle' : ''}
                  </p>
                  <FareInfo fare={line.fare} accepts_student_card={line.accepts_student_card} />
                </div>
              </header>

              {line.directions.length > 1 && (
                <div className="segmented directions" role="group" aria-label="Sens">
                  <ArrowsLeftRight aria-hidden="true" />
                  {line.directions.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={d.id === direction.id ? 'is-selected' : ''}
                      aria-pressed={d.id === direction.id}
                      onClick={() => {
                        setSharing(false)
                        setQuery({ sens: String(d.id) })
                      }}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              )}

              {meetingPoint && showShare && <MeetingShare to={meetingPoint} />}
            </div>

            <aside className="line-aside">
              {board >= 0 && (
                <div className="live-bar" role="status">
                  {tracking ? (
                    <>
                      <NavigationArrow weight="fill" aria-hidden="true" className="live-icon" />
                      <span>
                        {denied
                          ? 'Localisation refusée : le suivi est arrêté.'
                          : !position
                            ? 'Recherche de votre position…'
                            : onBoard
                              ? current < alight
                                ? `Prochain arrêt : ${stops[current + 1].name} · encore ${alight - current} arrêt${alight - current > 1 ? 's' : ''}`
                                : `Descendez ici : ${stops[alight].name}`
                              : `Rejoignez l’arrêt ${stops[board].name} · ${Math.round(toBoard)} m`}
                      </span>
                      <button type="button" className="live-stop" onClick={() => setTracking(false)}>
                        Arrêter
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn-locate" onClick={() => setTracking(true)}>
                      <Crosshair />
                      Suivre ma position pendant le trajet
                    </button>
                  )}
                </div>
              )}

              {stops.length > 0 && (
                <Suspense fallback={<div className="line-map" />}>
                  <LineMap
                    stops={stops}
                    geometry={direction.geometry ?? NO_GEOMETRY}
                    board={board}
                    alight={alight}
                    userLat={userLat}
                    userLng={userLng}
                    follow={tracking && position !== null}
                    onBoard={onBoard}
                    buses={busPins}
                    vehicle={line.type}
                  />
                </Suspense>
              )}

              {(trip || userLat !== undefined) && (
                <ul className="map-legend">
                  {userLat !== undefined && (
                    <li>
                      <span className="map-pin map-pin-user legend-pin" aria-hidden="true" /> Vous
                    </li>
                  )}
                  <li>
                    <span className="map-pin map-pin-board legend-pin" aria-hidden="true" /> Montée
                  </li>
                  {trip && (
                    <li>
                      <span className="map-pin map-pin-alight legend-pin" aria-hidden="true" /> Descente
                    </li>
                  )}
                </ul>
              )}

              {/* Quand passe le prochain bus : d'après le bus en direct, ou estimé d'après les passages relevés */}
              {(direction.has_history || buses.length > 0) && stops.length > 1 && !sharing && (
                <LineForecast
                  key={direction.id}
                  directionId={direction.id}
                  known={userLat !== undefined && userLng !== undefined ? { lat: userLat, lng: userLng } : null}
                />
              )}

              {stops.length > 1 && canShareLive(line.type) && (
                <TripShare
                  lineId={line.id}
                  fixedDirectionId={trip ? direction.id : null}
                  buses={buses}
                  sharing={sharing}
                  onSharingChange={setSharing}
                  onDirection={(id) => setQuery({ sens: String(id) }, { replace: true })}
                />
              )}
            </aside>

            <div className="line-main">
              {partial && (
                <div className="notice partial-notice">
                  <MapTrifold aria-hidden="true" size={22} />
                  <p>
                    {stops.length
                      ? 'On connaît seulement les terminus de cette ligne, et leur position est approximative. Les arrêts intermédiaires et le tracé sont en cours de relevé.'
                      : 'Les arrêts de cette ligne sont en cours de relevé : on n’a pas encore la position de ses terminus.'}{' '}
                    Vous la prenez&nbsp;? Signalez-nous ses arrêts ci-dessous.
                  </p>
                </div>
              )}
              <ServiceHours schedules={direction.schedules ?? []} />
              <ol className="stop-list">
                {stops.map((stop, i) => {
                  const ride = trip && i > board && i < alight
                  const role =
                    tracking && i === current && currentDistance < 150
                      ? 'Vous êtes ici'
                      : i === board
                        ? trip
                          ? 'Votre montée'
                          : 'Vous êtes ici'
                        : trip && i === alight
                          ? 'Votre descente'
                          : null
                  const classes = [
                    'stop-item',
                    i === board && 'is-key is-board',
                    trip && i === alight && 'is-key is-alight',
                    ride && 'is-ride',
                    trip && (i < board || i > alight) && 'is-off',
                    tracking && i === current && 'is-current',
                  ]
                  return (
                    <li key={`${stop.id}-${i}`} id={`arret-${i}`} className={classes.filter(Boolean).join(' ')}>
                      <span className="stop-number">{String(i + 1).padStart(2, '0')}</span>
                      <span className="stop-dot" aria-hidden="true" />
                      <span>
                        <Link to={`/arrets/${stop.slug}`} className="stop-name">
                          {stop.name}
                        </Link>
                        {role && <span className="stop-role">{role}</span>}
                      </span>
                    </li>
                  )
                })}
              </ol>

              <p className="form-note">
                Données&nbsp;:{' '}
                {partial ? (
                  'SOTRA, « Lignes et tarifs », juillet 2024 ; positions des terminus d’après OpenStreetMap'
                ) : (
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                    © OpenStreetMap contributors
                  </a>
                )}
                . Elles peuvent être incomplètes ou dépassées.
              </p>
              <ReportForm lineId={line.id} />
            </div>
          </div>
        )}
      </div>

      {trip && (
        <ArrivalDialog
          open={arrived && !dismissed}
          stopName={stops[alight]?.name ?? ''}
          onClose={() => {
            setDismissed(true)
            setTracking(false)
          }}
        />
      )}
    </section>
  )
}
