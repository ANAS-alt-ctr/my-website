
import React, { useState, useEffect } from 'react';
import { AppProvider, useAppStore } from './contexts/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { Parties } from './pages/Parties';
import { Billing } from './pages/Billing';
import { Invoices } from './pages/Invoices';
import { Settings } from './pages/Settings';
import { AIAnalysis } from './pages/AIAnalysis';
import { Auth } from './pages/Auth';
import { Expenses } from './pages/Expenses';
import { Payments } from './pages/Payments';
import { Reports } from './pages/Reports';
import { Cashbook } from './pages/Cashbook';
import { Orders } from './pages/Orders';

import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

const AppContent: React.FC = () => {
  const { state } = useAppStore();

  // Sync theme with document class for Tailwind dark mode
  useEffect(() => {
    if (state.settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.settings.theme]);

  if (!state.isAuthenticated) {
    return <Auth />;
  }

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/parties" element={<Parties />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/cashbook" element={<Cashbook />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/ai-insights" element={<AIAnalysis />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
