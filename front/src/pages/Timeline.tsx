import { ArrowRight, ArrowSquareOut } from '@phosphor-icons/react'
import { Link } from 'react-router'
import AppPromo from '../components/AppPromo'
import { buildTimeline, UPCOMING, type Milestone, type StatsMilestone } from '../lib/milestones'
import { useApi } from '../lib/useApi'
import { usePageMeta } from '../lib/usePageMeta'

/** « 31 octobre 2026 », ou « Novembre 2026 » quand le jour n'est pas connu. */
function dateLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const label = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    ...(day ? { day: 'numeric' } : {}),
  }).format(Date.UTC(year, month - 1, day || 1))
  return (label.charAt(0).toUpperCase() + label.slice(1)).replace(/^1 /, '1er ')
}

function MilestoneLink({ link }: { link: NonNullable<Milestone['link']> }) {
  return link.href.startsWith('/') ? (
    <Link to={link.href}>{link.label}</Link>
  ) : (
    <a className="icon-link" href={link.href} target="_blank" rel="noreferrer">
      {link.label}
      <ArrowSquareOut size={16} aria-hidden="true" />
    </a>
  )
}

export default function Timeline() {
  usePageMeta(
    'Le parcours de QuelBus, étape par étape | QuelBus',
    'De la première page en septembre 2026 à l’application Android : les grandes étapes de QuelBus, leurs dates, et ce qui arrive ensuite.',
  )

  // Sans réponse de l'API, la page montre les étapes écrites à la main
  const { data: stats } = useApi<StatsMilestone[]>('/stats/milestones')
  const steps = buildTimeline(stats ?? [])

  return (
    <>
      <section className="section page-section">
        <div className="container narrow">
          <h1 className="page-title">Le parcours de QuelBus</h1>
          <p className="lead">
            Ce que QuelBus sait faire, et quand c’est arrivé&nbsp;: d’abord ce qui arrive, puis chaque étape,
            de la plus récente à la toute première.
          </p>

          <h2 className="section-title">Prochains arrêts</h2>
          <ul className="timeline-next">
            {UPCOMING.map(({ icon: Icon, title }) => (
              <li key={title}>
                <span className="timeline-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                {title}
              </li>
            ))}
          </ul>
          <p className="timeline-link">
            <Link className="icon-link" to="/contact">
              Être prévenu quand c’est en ligne
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </p>

          <h2 className="section-title">Le chemin parcouru</h2>
          <ol className="route timeline">
            {steps.map((step, i) => (
              <li key={step.title} className={`route-item${i === 0 ? ' is-end' : ''}`}>
                {step.person ? (
                  <img
                    className="timeline-icon timeline-photo"
                    src={step.person.photo}
                    alt={step.person.name}
                    width="44"
                    height="44"
                    loading="lazy"
                  />
                ) : (
                  <span className="timeline-icon" aria-hidden="true">
                    <step.icon size={22} weight={i === 0 ? 'fill' : 'regular'} />
                  </span>
                )}
                <div>
                  <time dateTime={step.date}>{dateLabel(step.date)}</time>
                  <h3>{step.title}</h3>
                  {step.text && <p>{step.text}</p>}
                  {step.link && (
                    <p className="timeline-link">
                      <MilestoneLink link={step.link} />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <AppPromo />
    </>
  )
}
