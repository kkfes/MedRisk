import { Check, Share, SquarePlus } from 'lucide-react'
import { Reminder } from '../components/Reminder'
import { isAppleMobile, isInstalled, useInstallOffer } from '../device/install'
import { t } from '../i18n'
import { usePageTitle } from './usePageTitle'

/** How to put MedRisk on the Home Screen, and the reminder (FR-17). */
export function AppPage() {
  usePageTitle(t('install.title'))

  return (
    <>
      <h1>{t('install.title')}</h1>
      {isInstalled() ? null : (
        <>
          <p className="lead">{t('install.intro')}</p>
          <InstallCard />
        </>
      )}
      <Reminder />
    </>
  )
}

function InstallCard() {
  const openInstallWindow = useInstallOffer()
  const apple = isAppleMobile()

  return (
    <section className="card section" aria-labelledby="install-title">
      <img className="app-icon" src="/icon-192.png" alt="" width="72" height="72" />
      <h2 id="install-title">{t('install.card_title')}</h2>
      {openInstallWindow ? (
        <button className="btn" type="button" onClick={openInstallWindow}>
          {t('install.button')}
        </button>
      ) : (
        <>
          <h3>{t('install.ios_title')}</h3>
          <ol className="install-steps">
            <li>
              <Share aria-hidden="true" />
              {t('install.ios_share')}
            </li>
            <li>
              <SquarePlus aria-hidden="true" />
              {t('install.ios_add')}
            </li>
            <li>
              <Check aria-hidden="true" />
              {t('install.ios_confirm')}
            </li>
          </ol>
          {apple ? null : (
            <>
              <h3>{t('install.other_title')}</h3>
              <p>{t('install.other_text')}</p>
            </>
          )}
        </>
      )}
    </section>
  )
}
