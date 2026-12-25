import { ClipboardList, FlaskConical, History, House, LogOut, ShieldUser, UserRound } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { ApiContext } from './api/ApiContext'
import type { MedRiskApi } from './api/port'
import { RequireSession } from './auth/RequireSession'
import { SessionContext, useSession, useSessionStore } from './auth/SessionContext'
import { SessionStore } from './auth/sessionStore'
import { NewLabResults } from './components/NewLabResults'
import { LanguageSwitch } from './components/LanguageSwitch'
import { t, useLocale } from './i18n'
import { EMPTY_LABS, LabContext, useLabs } from './labs/store'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { AppPage } from './pages/AppPage'
import { AuthPage } from './pages/AuthPage'
import { CodeLoginPage } from './pages/CodeLoginPage'
import { DoctorSheetPage } from './pages/DoctorSheetPage'
import { HistoryPage } from './pages/HistoryPage'
import { HomePage } from './pages/HomePage'
import { LabHistoryPage } from './pages/LabHistoryPage'
import { LabsPage } from './pages/LabsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { QuestionnairePage } from './pages/QuestionnairePage'
import { ReceivedLabPage } from './pages/ReceivedLabPage'
import { ReportPage } from './pages/ReportPage'
import { ScreeningsPage } from './pages/ScreeningsPage'
import { ComplaintsContext, useComplaints } from './complaints/store'
import { NO_COMPLAINTS } from './complaints/symptoms'
import { DraftContext, EMPTY_DRAFT, useDraft } from './questionnaire/draft'

/**
 * The application shell: skip link, header, navigation, the notices, the main
 * landmark and the footer. The landmarks are the same as in the static
 * prototype (DIP-8), so the accessibility check of the prototype applies here.
 */
export function AppShell({
  api,
  session,
  children,
}: {
  api: MedRiskApi
  session?: SessionStore
  children: ReactNode
}) {
  const [store] = useState(() => session ?? new SessionStore())
  const draft = useState(EMPTY_DRAFT)
  const labs = useState(EMPTY_LABS)
  const complaints = useState(NO_COMPLAINTS)
  const locale = useLocale()

  return (
    <ApiContext.Provider value={api}>
      <SessionContext.Provider value={store}>
        <DraftContext.Provider value={draft}>
          <ComplaintsContext.Provider value={complaints}>
            <LabContext.Provider value={labs}>
              <div className="backdrop" aria-hidden="true" />
              <a className="skip-link" href="#main-content">
                {t('app.skip_to_content')}
              </a>

              <SiteHeader />

              {api.mode === 'mock' ? <p className="demo-notice">{t('app.mock_notice')}</p> : null}

              <MainContent>
                {/* A new language builds the page again. What the person entered is kept above. */}
                <Fragment key={locale}>{children}</Fragment>
              </MainContent>

              <footer className="site-footer">
                <p>
                  {t('app.footer_note')} <Link to="/app">{t('app.install_link')}</Link>
                </p>
              </footer>
            </LabContext.Provider>
          </ComplaintsContext.Provider>
        </DraftContext.Provider>
      </SessionContext.Provider>
    </ApiContext.Provider>
  )
}

function SiteHeader() {
  const { session } = useSession()
  const store = useSessionStore()
  const [, setDraft] = useDraft()
  const [, setLabs] = useLabs()
  const [, setComplaints] = useComplaints()

  function signOut() {
    // The answers belong to the person who signs out.
    setDraft(EMPTY_DRAFT)
    setLabs(EMPTY_LABS)
    setComplaints(NO_COMPLAINTS)
    store.end('signed_out')
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="site-header__brand" to="/">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="10" />
            <path d="M5 17h5l3-8 5 15 3.5-10 1.5 3h4" />
          </svg>
          {t('app.name')}
        </Link>
        <nav className="site-nav" aria-label={t('app.main_navigation')}>
          <NavLink to="/" end>
            <House aria-hidden="true" />
            {t('nav.home')}
          </NavLink>
          <NavLink to="/assessment">
            <ClipboardList aria-hidden="true" />
            {t('nav.assessment')}
          </NavLink>
          <NavLink to="/labs">
            <FlaskConical aria-hidden="true" />
            {t('nav.labs')}
          </NavLink>
          <NavLink to="/history">
            <History aria-hidden="true" />
            {t('nav.history')}
          </NavLink>
          {session?.user.role === 'admin' ? (
            <NavLink to="/admin">
              <ShieldUser aria-hidden="true" />
              {t('nav.admin')}
            </NavLink>
          ) : null}
        </nav>
        <div className="site-header__account">
          <LanguageSwitch />
          {session ? (
            <>
              <Link
                className="site-header__user"
                to="/account"
                aria-label={t('nav.account', { email: session.user.email })}
              >
                <UserRound aria-hidden="true" />
                <span>{session.user.email}</span>
              </Link>
              <button
                className="icon-button"
                type="button"
                title={t('nav.sign_out')}
                aria-label={t('nav.sign_out')}
                onClick={signOut}
              >
                <LogOut aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link className="site-header__sign-in" to="/login">
                {t('nav.sign_in')}
              </Link>
              <Link className="btn btn--small site-header__register" to="/register">
                {t('nav.register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

/**
 * The main landmark. After a change of the page the focus and the scroll
 * position move to its start, as they would with a full page load.
 */
function MainContent({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { notice } = useSession()
  const store = useSessionStore()
  const navigate = useNavigate()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      window.scrollTo(0, 0)
      mainRef.current?.focus({ preventScroll: true })
    }
  }, [pathname])

  // A click on a notification while the site is open, see public/sw.js.
  useEffect(() => {
    const worker = navigator.serviceWorker
    if (!worker) return
    const open = (event: MessageEvent<{ open?: string }>) => {
      if (event.data.open) navigate(event.data.open)
    }
    worker.addEventListener('message', open)
    return () => worker.removeEventListener('message', open)
  }, [navigate])

  return (
    <main className="site-main" id="main-content" tabIndex={-1} ref={mainRef}>
      {notice ? (
        <div className="notice session-notice" role="status">
          <span>{t(`session.${notice}`)}</span>
          <button className="link-button" type="button" onClick={store.dismissNotice}>
            {t('session.dismiss')}
          </button>
        </div>
      ) : null}
      <NewLabResults />
      {children}
    </main>
  )
}

/** The routes of the application. A guest can use everything but the saved data. */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/login/code" element={<CodeLoginPage />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route path="/assessment" element={<QuestionnairePage />} />
      <Route path="/labs" element={<LabsPage />} />
      <Route
        path="/history/labs"
        element={
          <RequireSession>
            <LabHistoryPage />
          </RequireSession>
        }
      />
      {/* The first address of the page, kept for saved links. */}
      <Route path="/labs/history" element={<Navigate to="/history/labs" replace />} />
      {/* Where the notification about a new result leads. */}
      <Route
        path="/labs/received/:id"
        element={
          <RequireSession>
            <ReceivedLabPage />
          </RequireSession>
        }
      />
      <Route path="/app" element={<AppPage />} />
      <Route path="/screenings" element={<ScreeningsPage />} />
      {/* Where a reminder leads: the result of a guest would not be saved. */}
      <Route
        path="/reminder"
        element={
          <RequireSession>
            <Navigate to="/assessment" replace />
          </RequireSession>
        }
      />
      <Route path="/report/:id" element={<ReportPage />} />
      <Route
        path="/history"
        element={
          <RequireSession>
            <HistoryPage />
          </RequireSession>
        }
      />
      <Route
        path="/account"
        element={
          <RequireSession>
            <AccountPage />
          </RequireSession>
        }
      />
      <Route
        path="/doctor"
        element={
          <RequireSession>
            <DoctorSheetPage />
          </RequireSession>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireSession>
            <AdminPage />
          </RequireSession>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

/** The whole application. */
export function App({ api, session }: { api: MedRiskApi; session: SessionStore }) {
  return (
    <BrowserRouter>
      <AppShell api={api} session={session}>
        <AppRoutes />
      </AppShell>
    </BrowserRouter>
  )
}
