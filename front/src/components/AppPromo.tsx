import { AndroidLogo } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { APK_SIZE } from '../lib/config'

/** Présentation de l'application Android, avec l'accès à la page d'installation. */
export default function AppPromo() {
  return (
    <section className="section section-app" aria-labelledby="app-titre">
      <div className="container app-promo">
        <img src="/icon-512.png" alt="" width="132" height="132" loading="lazy" />
        <div className="app-promo-text">
          <h2 id="app-titre">QuelBus dans votre poche</h2>
          <p className="lead">L’application Android trouve votre bus depuis là où vous êtes.</p>
          <ul className="check-list">
            <li>Les bus en direct sur une carte plein écran</li>
            <li>Les prochains passages estimés aux arrêts près de vous</li>
            <li>«&nbsp;Je suis dans ce bus&nbsp;» continue même écran éteint</li>
          </ul>
        </div>
        <div className="app-promo-action">
          <Link className="btn btn-primary btn-lg" to="/application">
            <AndroidLogo size={24} weight="fill" aria-hidden="true" />
            Installer l’application
          </Link>
          <p className="muted">Gratuite · {APK_SIZE} · Android 7 ou plus récent</p>
        </div>
      </div>
    </section>
  )
}
