import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Layout        from './components/Layout';
import Login         from './pages/Login';
import Dashboard     from './pages/Dashboard';
import Clients       from './pages/Clients';
import Invoices      from './pages/Invoices';
import Users         from './pages/Users';
import Reports       from './pages/Reports';

// ── Protected route wrapper ────────────────────────────────────────────────────
const ProtectedRoute = ({ children, resource }) => {
  const { user, loading, canAccess } = useAuth();

  if (loading) return <div className="app-loader"><span className="spin" style={{display:'inline-block',width:28,height:28,border:'3px solid var(--border)',borderTopColor:'var(--accent)',borderRadius:'50%'}} /></div>;

  if (!user)                         return <Navigate to="/login" replace />;
  if (resource && !canAccess(resource)) return <Navigate to="/dashboard" replace />;

  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />

        <Route path="dashboard" element={
          <ProtectedRoute resource="dashboard"><Dashboard /></ProtectedRoute>
        } />
        <Route path="clients" element={
          <ProtectedRoute resource="clients"><Clients /></ProtectedRoute>
        } />
        <Route path="invoices" element={
          <ProtectedRoute resource="invoices"><Invoices /></ProtectedRoute>
        } />
        <Route path="users" element={
          <ProtectedRoute resource="users"><Users /></ProtectedRoute>
        } />
        <Route path="reports" element={
          <ProtectedRoute resource="reports"><Reports /></ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
