import { createBrowserRouter, Navigate } from 'react-router';
import { Placeholder } from '../components/Placeholder.jsx';
import { PublicOnly, RequireAuth, RequireRole, RootRedirect } from './guards.jsx';
import { PatientLayout } from './PatientLayout.jsx';
import { CaregiverLayout } from './CaregiverLayout.jsx';
import { LoginScreen } from '../features/auth/LoginScreen.jsx';
import { SignupScreen } from '../features/auth/SignupScreen.jsx';
import { ProfileScreen } from '../features/profile/ProfileScreen.jsx';
import { TodayScreen } from '../features/today/TodayScreen.jsx';
import { MedListScreen } from '../features/meds/MedListScreen.jsx';
import { MedFormScreen } from '../features/meds/MedFormScreen.jsx';
import { HistoryScreen } from '../features/history/HistoryScreen.jsx';
import { AssistantScreen } from '../features/assistant/AssistantScreen.jsx';
import { DashboardScreen } from '../features/caregiver/DashboardScreen.jsx';
import { PatientDetailScreen } from '../features/caregiver/PatientDetailScreen.jsx';
import { LinkScreen } from '../features/caregiver/LinkScreen.jsx';

const P = (titleKey) => <Placeholder titleKey={titleKey} />;

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  {
    path: '/login',
    element: (
      <PublicOnly>
        <LoginScreen />
      </PublicOnly>
    ),
  },
  {
    path: '/signup',
    element: (
      <PublicOnly>
        <SignupScreen />
      </PublicOnly>
    ),
  },
  {
    path: '/p',
    element: (
      <RequireAuth>
        <RequireRole role="patient">
          <PatientLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="today" replace /> },
      { path: 'today', element: <TodayScreen /> },
      { path: 'meds', element: <MedListScreen /> },
      { path: 'meds/new', element: <MedFormScreen /> },
      { path: 'meds/:medId', element: P('nav.editMed') },
      { path: 'assistant', element: <AssistantScreen /> },
      { path: 'history', element: <HistoryScreen /> },
      { path: 'profile', element: <ProfileScreen /> },
    ],
  },
  {
    path: '/c',
    element: (
      <RequireAuth>
        <RequireRole role="caregiver">
          <CaregiverLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <DashboardScreen /> },
      { path: 'patients/:uid', element: <PatientDetailScreen /> },
      { path: 'link', element: <LinkScreen /> },
      { path: 'profile', element: <ProfileScreen /> },
    ],
  },
  { path: '*', element: P('notFound.title') },
]);
