import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AIChatWidget from './AIChatWidget';
import {
  LayoutDashboard, Users, FileText, BarChart2,
  Building2, LogOut, Menu, X, Zap, ChevronRight,
  Bell, Settings
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard, resource: 'dashboard' },
  { to: '/clients',   label: 'Clients',    icon: Building2,       resource: 'clients'   },
  { to: '/invoices',  label: 'Invoices',   icon: FileText,        resource: 'invoices'  },
  { to: '/users',     label: 'Team',       icon: Users,           resource: 'users'     },
  { to: '/reports',   label: 'Reports',    icon: BarChart2,       resource: 'reports'   },
];

const ROLE_COLORS = {
  admin:              '#4f8ef7',
  sales_manager:      '#34d399',
  accountant:         '#fbbf24',
  customer_support:   '#a78bfa',
  operations_manager: '#22d3ee',
};

const ROLE_LABELS = {
  admin:              'Admin',
  sales_manager:      'Sales Mgr',
  accountant:         'Accountant',
  customer_support:   'Support',
  operations_manager: 'Ops Mgr',
};

export default function Layout() {
  const { user, logout, canAccess } = useAuth();
  const navigate   = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };
  const roleColor    = ROLE_COLORS[user?.role] || '#4f8ef7';

  return (
    <div style={styles.root}>
      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside style={{ ...styles.sidebar, transform: open ? 'translateX(0)' : undefined }} className="sidebar">
        {/* Logo */}
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={18} color="#0b0f1a" /></div>
          <span style={styles.logoText}>Action<strong>Aura</strong></span>
          <button style={styles.mobileClose} onClick={() => setOpen(false)}>
            <X size={18} color="var(--text-secondary)" />
          </button>
        </div>

        {/* User badge */}
        <div style={styles.userBadge}>
          <div style={{ ...styles.avatar, background: roleColor }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div style={styles.userInfo}>
            <span style={styles.userName}>{user?.name}</span>
            <span style={{ ...styles.rolePill, background: `${roleColor}22`, color: roleColor }}>
              {ROLE_LABELS[user?.role]}
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav style={styles.nav}>
          <span style={styles.navSection}>NAVIGATION</span>
          {NAV_ITEMS.filter((n) => canAccess(n.resource)).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              style={({ isActive }) => ({
                ...styles.navLink,
                ...(isActive ? styles.navLinkActive : {}),
              })}
            >
              <Icon size={17} />
              <span>{label}</span>
              {({ isActive }) => isActive && <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <button style={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Mobile overlay */}
      {open && <div style={styles.overlay} onClick={() => setOpen(false)} />}

      {/* ── Main content ────────────────────────────────────────────────────── */}
      <div style={styles.main}>
        {/* Header */}
        <header style={styles.header}>
          <button style={styles.menuBtn} onClick={() => setOpen(true)}>
            <Menu size={20} />
          </button>
          <div style={styles.headerLeft}>
            <div style={styles.searchBox}>
              <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>⌘ Ask Aura anything…</span>
            </div>
          </div>
          <div style={styles.headerRight}>
            <button style={styles.iconBtn}><Bell size={18} /></button>
            <button style={styles.iconBtn}><Settings size={18} /></button>
            <div style={{ ...styles.avatar, ...styles.headerAvatar, background: roleColor }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page */}
        <main style={styles.page}>
          <Outlet />
        </main>
      </div>

      {/* AI Chat Widget */}
      <AIChatWidget />
    </div>
  );
}

const styles = {
  root: {
    display: 'flex',
    minHeight: '100vh',
    background: 'var(--bg-base)',
  },
  sidebar: {
    width: 'var(--sidebar-w)',
    minWidth: 'var(--sidebar-w)',
    background: 'var(--bg-surface)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    zIndex: 40,
    transition: 'transform .25s ease',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '18px 20px',
    borderBottom: '1px solid var(--border)',
  },
  logoIcon: {
    width: 30, height: 30,
    background: 'var(--accent)',
    borderRadius: 8,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 12px var(--accent-glow)',
  },
  logoText: {
    fontSize: 16,
    color: 'var(--text-primary)',
    letterSpacing: '-0.3px',
    flex: 1,
  },
  mobileClose: {
    display: 'none',
    background: 'none', border: 'none', padding: 4,
    '@media (max-width:768px)': { display: 'flex' },
  },
  userBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 16px',
    margin: '12px',
    background: 'var(--bg-elevated)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
  },
  avatar: {
    width: 34, height: 34,
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontWeight: 700, color: '#0b0f1a',
    flexShrink: 0,
  },
  userInfo: { display: 'flex', flexDirection: 'column', gap: 3, overflow: 'hidden' },
  userName: { fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  rolePill: {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.5px',
    padding: '1px 7px', borderRadius: 99, width: 'fit-content',
    textTransform: 'uppercase',
  },
  nav: { flex: 1, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 2 },
  navSection: { fontSize: 10, fontWeight: 700, letterSpacing: '1px', color: 'var(--text-muted)', padding: '10px 10px 6px', textTransform: 'uppercase' },
  navLink: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '9px 12px', borderRadius: 'var(--radius-sm)',
    color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500,
    transition: 'all .15s', border: 'none', background: 'none',
    textDecoration: 'none',
  },
  navLinkActive: {
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
    fontWeight: 600,
  },
  logoutBtn: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '12px 20px',
    color: 'var(--text-muted)', fontSize: 13,
    background: 'none', border: 'none',
    borderTop: '1px solid var(--border)',
    transition: 'color .15s',
  },
  main: {
    flex: 1, display: 'flex', flexDirection: 'column',
    minWidth: 0, overflow: 'hidden',
  },
  header: {
    height: 'var(--header-h)',
    background: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center',
    padding: '0 20px', gap: 12,
    position: 'sticky', top: 0, zIndex: 30,
  },
  menuBtn: {
    display: 'none', background: 'none', border: 'none',
    color: 'var(--text-secondary)', padding: 4,
  },
  headerLeft: { flex: 1 },
  searchBox: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '7px 14px',
    maxWidth: 320,
    cursor: 'pointer',
  },
  headerRight: { display: 'flex', alignItems: 'center', gap: 8 },
  iconBtn: {
    background: 'none', border: 'none',
    color: 'var(--text-secondary)', padding: 7,
    borderRadius: 'var(--radius-sm)',
    display: 'flex', alignItems: 'center',
  },
  headerAvatar: { width: 32, height: 32, fontSize: 13 },
  page: { flex: 1, overflowY: 'auto', padding: '24px' },
  overlay: {
    display: 'none',
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,.5)', zIndex: 35,
  },
};
