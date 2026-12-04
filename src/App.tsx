/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { BazarView } from './components/BazarView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JomaView } from './components/JomaView';
import { ManagerAccountingView } from './components/ManagerAccountingView';
import { ManagerAdminView } from './components/ManagerAdminView';
import { ManagerMembersView } from './components/ManagerMembersView';
import { MealsView } from './components/MealsView';
import { PreviousMonthsView } from './components/PreviousMonthsView';
import { ProfileView } from './components/ProfileView';
import { ReportsView } from './components/ReportsView';
import { StatisticsView } from './components/StatisticsView';
import { MessProvider, useMess } from './context/MessContext';
import { ThemeProvider } from './context/ThemeContext';

const MessRouter: React.FC = () => {
  const { mode, route } = useMess();

  if (mode === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-emerald-700 dark:border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">মেস ম্যানেজার লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (mode === 'unauthenticated') {
    return <AuthScreen />;
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardView />}
      {route === 'meals' && <MealsView />}
      {route === 'bazar' && <BazarView />}
      {route === 'joma' && <JomaView />}
      {route === 'statistics' && <StatisticsView />}
      {route === 'history' && <PreviousMonthsView />}
      {route === 'reports' && <ReportsView />}
      {route === 'profile' && <ProfileView />}
      {route === 'members' && <ManagerMembersView />}
      {route === 'accounting' && <ManagerAccountingView />}
      {route === 'admin' && <ManagerAdminView />}
    </AppShell>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <MessProvider>
          <MessRouter />
        </MessProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
