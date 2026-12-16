import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { HQView } from './components/views/HQView'
import { PlayView } from './components/views/PlayView/PlayView'
import { CodexView } from './components/views/CodexView'
import { ArmoryView } from './components/views/ArmoryView'
import { UpgradeTreeView } from './components/views/UpgradeTreeView'
import { ShopView } from './components/views/ShopView'
import { LeaderboardsView } from './components/views/LeaderboardsView'
import { ProfileView } from './components/views/ProfileView'
import { ChangelogsView } from './components/views/ChangelogsView'
import { LoginView } from './components/views/LoginView'
import { ToastProvider } from './components/ui/ToastContainer'
import { SettingsModalHost } from './components/ui/SettingsModal'
import { DevPanel } from './components/ui/DevPanel'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { CloudSyncBridge } from './components/ui/CloudSyncBridge'
import { AudioProvider } from './context/AudioContext'
import { AccessibilityProvider, AccessibilityStyles } from './context/AccessibilityContext'
import { UpgradeTreeTransitionProvider } from './context/UpgradeTreeTransitionContext'

export default function App() {
  return (
    <ErrorBoundary>
      <AccessibilityProvider>
        <AudioProvider>
          <ToastProvider position="bottom-right">
            <CloudSyncBridge />
            <AccessibilityStyles />
            <BrowserRouter>
              <UpgradeTreeTransitionProvider>
                <Routes>
                  <Route path="/" element={<Layout />}>
                    <Route index element={<Navigate to="/hq" replace />} />
                    <Route path="hq" element={<HQView />} />
                    <Route path="play" element={<PlayView />} />
                    <Route path="codex" element={<CodexView />} />
                    <Route path="armory" element={<ArmoryView />} />
                    <Route path="upgrade-tree" element={<UpgradeTreeView />} />
                    <Route path="talents" element={<Navigate to="/upgrade-tree" replace />} />
                    <Route path="shop" element={<ShopView />} />
                    <Route path="leaderboards" element={<LeaderboardsView />} />
                    <Route path="profile" element={<ProfileView />} />
                    <Route path="changelogs" element={<ChangelogsView />} />
                    <Route path="login" element={<LoginView />} />
                    <Route path="*" element={<Navigate to="/hq" replace />} />
                  </Route>
                </Routes>
                <DevPanel />
              </UpgradeTreeTransitionProvider>
            </BrowserRouter>
            <SettingsModalHost />
          </ToastProvider>
        </AudioProvider>
      </AccessibilityProvider>
    </ErrorBoundary>
  )
}
