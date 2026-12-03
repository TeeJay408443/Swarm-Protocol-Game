import { ClerkProvider, Show, SignIn, SignUp } from '@clerk/react'
import { publishableKeyFromHost } from '@clerk/react/internal'
import { dark } from '@clerk/themes'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Redirect, Router as WouterRouter, Route as WouterRoute, Switch, useLocation } from 'wouter'
import { Layout } from './components/layout/Layout'
import { HQView } from './components/views/HQView'
import { PlayView } from './components/views/PlayView/PlayView'
import { CodexView } from './components/views/CodexView'
import { ArmoryView } from './components/views/ArmoryView'
import { ShopView } from './components/views/ShopView'
import { LeaderboardsView } from './components/views/LeaderboardsView'
import { ProfileView } from './components/views/ProfileView'
import { LoginView } from './components/views/LoginView'
import { ToastProvider } from './components/ui/ToastContainer'
import { AudioSettingsButton } from './components/ui/AudioSettings'
import { AccessibilitySettingsButton } from './components/ui/AccessibilitySettings'
import { DevPanel } from './components/ui/DevPanel'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { CloudSyncBridge } from './components/ui/CloudSyncBridge'
import { FirebaseIdentityBridge } from './components/auth/FirebaseIdentityBridge'
import { AudioProvider } from './context/AudioContext'
import { AccessibilityProvider, AccessibilityStyles } from './context/AccessibilityContext'

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
const clerkPublishableKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
)
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path
}

const clerkAppearance = {
  theme: dark,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`
  },
  variables: {
    colorPrimary: '#22d3ee',
    colorForeground: '#e2e8f0',
    colorMutedForeground: '#94a3b8',
    colorDanger: '#f87171',
    colorBackground: '#0b1220',
    colorInput: '#111827',
    colorInputForeground: '#f8fafc',
    colorNeutral: '#e2e8f0',
    fontFamily: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
    borderRadius: '12px'
  },
  elements: {
    cardBox: 'bg-slate-950 border border-cyan-300/30 shadow-2xl w-[440px] max-w-full',
    card: '!bg-transparent !shadow-none !border-0',
    footer: '!bg-transparent !shadow-none !border-0',
    headerTitle: 'text-slate-100',
    headerSubtitle: 'text-slate-400',
    formFieldLabel: 'text-slate-300',
    socialButtonsBlockButtonText: 'text-slate-100',
    socialButtonsBlockButton: 'border border-slate-700 hover:bg-slate-800',
    formButtonPrimary: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
    formFieldInput: 'bg-slate-900 border-slate-700 text-slate-100',
    footerActionText: 'text-slate-400',
    footerActionLink: 'text-cyan-300 hover:text-cyan-200',
    dividerText: 'text-slate-400',
    alertText: 'text-red-300',
    formFieldErrorText: 'text-red-300'
  }
}

function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-carbon px-4 py-10">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        forceRedirectUrl={`${basePath}/hq`}
      />
    </main>
  )
}

function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-carbon px-4 py-10">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        forceRedirectUrl={`${basePath}/hq`}
      />
    </main>
  )
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/hq" />
      </Show>
      <Show when="signed-out">
        <GameApplication />
      </Show>
    </>
  )
}

function GameApplication() {
  return (
    <ErrorBoundary>
      <AccessibilityProvider>
        <AudioProvider>
          <ToastProvider position="bottom-right">
            <FirebaseIdentityBridge />
            <CloudSyncBridge />
            <AccessibilityStyles />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<Navigate to="/hq" replace />} />
                  <Route path="hq" element={<HQView />} />
                  <Route path="play" element={<PlayView />} />
                  <Route path="codex" element={<CodexView />} />
                  <Route path="armory" element={<ArmoryView />} />
                  <Route path="shop" element={<ShopView />} />
                  <Route path="leaderboards" element={<LeaderboardsView />} />
                  <Route path="profile" element={<ProfileView />} />
                  <Route path="login" element={<LoginView />} />
                  <Route path="*" element={<Navigate to="/hq" replace />} />
                </Route>
              </Routes>
              <DevPanel />
            </BrowserRouter>
            <AccessibilitySettingsButton />
            <AudioSettingsButton />
          </ToastProvider>
        </AudioProvider>
      </AccessibilityProvider>
    </ErrorBoundary>
  )
}

function ClerkRoutes() {
  const [, setLocation] = useLocation()

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
      localization={{
        signIn: { start: { title: 'Welcome back, Operative', subtitle: 'Sign in to sync your game progress.' } },
        signUp: { start: { title: 'Create your operative account', subtitle: 'Your progress will follow you across devices.' } }
      }}
    >
      <Switch>
        <WouterRoute path="/sign-in/*?" component={SignInPage} />
        <WouterRoute path="/sign-up/*?" component={SignUpPage} />
        <WouterRoute path="/" component={HomeRedirect} />
        <WouterRoute path="/*?" component={GameApplication} />
      </Switch>
    </ClerkProvider>
  )
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkRoutes />
    </WouterRouter>
  )
}
