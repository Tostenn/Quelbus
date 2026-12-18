import { useEffect, useState } from 'react'
import { Broadcast, MagnifyingGlass } from '@phosphor-icons/react'
import { useNavigate } from 'react-router'
import LineBadge from './LineBadge'
import { fetchLinesNear, type LineRef, type LineSummary } from '../lib/api'
import { normalize, TYPE_LABELS } from '../lib/search'
import { canShareLive } from '../lib/trips'
import { useApi } from '../lib/useApi'

type Props = { lat: number; lng: number }

const MAX_FOUND = 6

/** Après le partage d'un lieu : si l'usager est à bord d'un bus, il peut aussi le montrer en direct. */
export default function OnBoardOffer({ lat, lng }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <div className="on-board">
      <p>
        <strong>Vous êtes dans un bus&nbsp;?</strong> Continuez à partager votre position&nbsp;: les autres voyageurs
        verront le bus avancer en direct. C’est anonyme, et vous arrêtez quand vous voulez.
      </p>
      {open ? (
        <LinePicker lat={lat} lng={lng} />
      ) : (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
          <Broadcast size={20} aria-hidden="true" />
          Oui, je suis dans un bus
        </button>
      )}
    </div>
  )
}

function LinePicker({ lat, lng }: Props) {
  const navigate = useNavigate()
  const { data: all, error } = useApi<LineSummary[]>('/lines')
  const [near, setNear] = useState<LineRef[] | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchLinesNear(lat, lng, controller.signal)
      .then((lines) => setNear(lines.filter((line) => canShareLive(line.type))))
      .catch(() => !controller.signal.aborted && setNear([]))
    return () => controller.abort()
  }, [lat, lng])

  const words = normalize(query).split(/\s+/).filter(Boolean)
  const found = words.length
    ? (all ?? [])
        .filter((line) => {
          if (!canShareLive(line.type)) return false
          const text = normalize(`${line.ref ?? ''} ${line.name}`)
          return words.every((word) => text.includes(word))
        })
        // Le numéro exact d'abord : « 8 » propose la ligne 8 avant la 81
        .sort((a, b) => Number(normalize(b.ref ?? '') === words[0]) - Number(normalize(a.ref ?? '') === words[0]))
        .slice(0, MAX_FOUND)
    : null
  const lines: LineRef[] = found ?? near ?? []

  return (
    <div className="on-board-picker">
      <label className="filter-search">
        <MagnifyingGlass aria-hidden="true" />
        <span className="visually-hidden">Quelle ligne&nbsp;?</span>
        <input type="search" placeholder="Quelle ligne ? 81, Adjamé…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p className="meet-note" aria-live="polite">
        {found
          ? found.length
            ? 'Touchez votre ligne pour la montrer en direct.'
            : error
              ? 'La liste des lignes n’a pas pu être chargée. Vérifiez votre connexion.'
              : all
                ? 'Aucune ligne ne correspond.'
                : 'Chargement des lignes…'
          : near === null
            ? 'Recherche des lignes autour de vous…'
            : near.length
              ? 'Lignes qui passent près de vous. Touchez la vôtre pour la montrer en direct.'
              : 'Tapez le numéro ou le nom de votre ligne.'}
      </p>
      {lines.length > 0 && (
        <ul>
          {lines.map((line) => (
            <li key={line.id}>
              {/* L'intention passe par l'état de navigation, pas par l'adresse : un lien partagé ne lance jamais le partage */}
              <button type="button" onClick={() => navigate(`/lignes/${line.slug}`, { state: { share: true } })}>
                <LineBadge refNumber={line.ref} type={line.type} size="sm" />
                <span>
                  <strong>{line.name}</strong>
                  <span className="muted">{TYPE_LABELS[line.type]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
