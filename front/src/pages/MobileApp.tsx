import { Link } from 'react-router'
import { DownloadSimple } from '@phosphor-icons/react'
import { APK_SIZE, APK_URL, APK_VERSION } from '../lib/config'
import { usePageMeta } from '../lib/usePageMeta'

const steps = [
  {
    title: 'Téléchargez le fichier',
    text: 'Ouvrez cette page sur votre téléphone Android et appuyez sur «\u00a0Télécharger l’application\u00a0». Si le navigateur demande une confirmation, acceptez.',
  },
  {
    title: 'Ouvrez-le',
    text: 'Touchez la notification de fin de téléchargement, ou retrouvez «\u00a0quelbus.apk\u00a0» dans le dossier Téléchargements.',
  },
  {
    title: 'Autorisez l’installation',
    text: 'La première fois, Android demande d’autoriser votre navigateur à installer des applications : appuyez sur Paramètres, activez l’autorisation, puis revenez en arrière.',
  },
  {
    title: 'Installez',
    text: 'Appuyez sur «\u00a0Installer\u00a0». Vous pouvez ensuite retirer l’autorisation donnée au navigateur dans les paramètres du téléphone.',
  },
]

export default function MobileApp() {
  usePageMeta(
    'Télécharger l’application Android | QuelBus',
    'Installez QuelBus sur votre téléphone Android : quel bus prendre, les lignes, les arrêts et les bus près de vous. Gratuit.',
  )

  return (
    <section className="section page-section">
      <div className="container narrow prose">
        <h1 className="page-title">QuelBus sur votre téléphone</h1>
        <p className="lead">
          Trouver votre bus, voir ceux qui passent près de vous et montrer le vôtre en direct&nbsp;: l’application Android est
          gratuite. Elle n’est pas encore sur le Play Store, vous pouvez l’installer directement d’ici.
        </p>

        <div className="app-download">
          <a className="btn btn-primary btn-lg" href={APK_URL}>
            <DownloadSimple size={22} weight="bold" aria-hidden="true" />
            Télécharger l’application
          </a>
          <p className="muted">
            Version {APK_VERSION} · {APK_SIZE} · Android 7 ou plus récent
          </p>
        </div>

        <h2 className="section-title">Comment l’installer</h2>
        <ol className="route app-steps">
          {steps.map((step, i) => (
            <li key={step.title} className={`route-item${i === steps.length - 1 ? ' is-end' : ''}`}>
              <span className="route-stop" aria-hidden="true" />
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="section-title">Bon à savoir</h2>
        <ul className="check-list">
          <li>Android prévient que le fichier ne vient pas du Play Store&nbsp;: c’est normal pour toute application installée depuis un site.</li>
          <li>Téléchargez QuelBus uniquement depuis quelbus.ci, pas depuis un fichier reçu par message.</li>
          <li>L’application ne se met pas à jour toute seule&nbsp;: revenez ici pour installer une nouvelle version par-dessus l’ancienne.</li>
          <li>Il faut une connexion internet. La position n’est utilisée que si vous l’autorisez.</li>
        </ul>

        <h2 className="section-title">Vous avez un iPhone&nbsp;?</h2>
        <p>
          L’application iPhone n’est pas encore disponible. En attendant, <Link to="/recherche">le site</Link> donne les
          mêmes réponses. <Link to="/contact">Laissez votre email</Link> pour être prévenu.
        </p>
      </div>
    </section>
  )
}
