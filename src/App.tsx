import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { Navigation } from './components/Navigation'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ErrorBoundary } from './components/ErrorBoundary'
import { lazy, Suspense } from 'react'

const AuthPage = lazy(() => import('./pages/AuthPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const TrialRequestPage = lazy(() => import('./pages/TrialRequestPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const PlayersPage = lazy(() => import('./pages/PlayersPage'))
const PlayerProfilePage = lazy(() => import('./pages/PlayerProfilePage'))
const CoachesPage = lazy(() => import('./pages/CoachesPage'))
const ClubsPage = lazy(() => import('./pages/ClubsPage'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const CoursesPage = lazy(() => import('./pages/CoursesPage'))
const EventsPage = lazy(() => import('./pages/EventsPage'))
const LadderPage = lazy(() => import('./pages/LadderPage'))
const TeamsPage = lazy(() => import('./pages/TeamsPage'))
const StringingPage = lazy(() => import('./pages/StringingPage'))
const BillingPage = lazy(() => import('./pages/BillingPage'))
const ReportsPage = lazy(() => import('./pages/ReportsPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const UserManagementPage = lazy(() => import('./pages/UserManagementPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const BetaTestGuidePage = lazy(() => import('./pages/BetaTestGuidePage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-600 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const { session } = useAuth()

  if (!session) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/proefles" element={<TrialRequestPage />} />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <Navigation>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/players" element={<ProtectedRoute roles={['coach', 'manager', 'owner']}><PlayersPage /></ProtectedRoute>} />
          <Route path="/players/:id" element={<ProtectedRoute roles={['coach', 'manager', 'owner']}><PlayerProfilePage /></ProtectedRoute>} />
          <Route path="/coaches" element={<ProtectedRoute roles={['coach', 'manager', 'owner']}><CoachesPage /></ProtectedRoute>} />
          <Route path="/clubs" element={<ProtectedRoute roles={['manager', 'owner']}><ClubsPage /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
          <Route path="/courses" element={<ProtectedRoute><CoursesPage /></ProtectedRoute>} />
          <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
          <Route path="/ladder" element={<ProtectedRoute><LadderPage /></ProtectedRoute>} />
          <Route path="/teams" element={<ProtectedRoute><TeamsPage /></ProtectedRoute>} />
          <Route path="/stringing" element={<ProtectedRoute><StringingPage /></ProtectedRoute>} />
          <Route path="/billing" element={<ProtectedRoute><BillingPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute roles={['manager', 'owner']}><ReportsPage /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute roles={['manager', 'owner']}><UserManagementPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/proefles" element={<TrialRequestPage />} />
          <Route path="/beta-guide" element={<ProtectedRoute roles={['beta_tester', 'manager', 'owner']}><BetaTestGuidePage /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </Navigation>
    </ErrorBoundary>
  )
}
