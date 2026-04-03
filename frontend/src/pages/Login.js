import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { role: 'Admin',        email: 'admin@aura.io',   password: 'password123' },
  { role: 'Sales Mgr',   email: 'sarah@aura.io',   password: 'password123' },
  { role: 'Accountant',  email: 'omar@aura.io',    password: 'password123' },
  { role: 'Support',     email: 'priya@aura.io',   password: 'password123' },
  { role: 'Ops Mgr',     email: 'james@aura.io',   password: 'password123' },
];

export default function Login() {
  const [email,    setEmail]    = useState('admin@aura.io');
  const [password, setPassword] = useState('password123');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const { login }    = useAuth();
  const navigate     = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => { setEmail(acc.email); setPassword(acc.password); };

  return (
    <div style={styles.root}>
      {/* Background grid */}
      <div style={styles.grid} />

      <div style={styles.card} className="fade-in">
        {/* Logo */}
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={22} color="#0b0f1a" /></div>
          <div>
            <div style={styles.logoText}>Action<strong>Aura</strong> Lite</div>
            <div style={styles.logoSub}>Enterprise AI Platform</div>
          </div>
        </div>

        <h1 style={styles.heading}>Welcome back</h1>
        <p style={styles.sub}>Sign in to your workspace</p>

        {error && (
          <div style={styles.errorBox}>
            <span style={{ fontSize: 13 }}>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <div style={styles.inputWrap}>
              <Mail size={15} style={styles.inputIcon} />
              <input
                type="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input} placeholder="you@company.com"
                required autoComplete="email"
              />
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <div style={styles.inputWrap}>
              <Lock size={15} style={styles.inputIcon} />
              <input
                type={showPw ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ ...styles.input, paddingRight: 40 }} placeholder="••••••••"
                required autoComplete="current-password"
              />
              <button type="button" style={styles.eyeBtn} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? <Loader2 size={16} className="spin" /> : 'Sign In'}
          </button>
        </form>

        {/* Demo accounts */}
        <div style={styles.demoSection}>
          <span style={styles.demoLabel}>Quick demo login</span>
          <div style={styles.demoGrid}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button key={acc.email} style={styles.demoBtn} onClick={() => fillDemo(acc)}>
                {acc.role}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  root: {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg-base)', position: 'relative', padding: 20,
  },
  grid: {
    position: 'absolute', inset: 0,
    backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
    backgroundSize: '50px 50px',
    opacity: 0.4,
    maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, #000 40%, transparent 100%)',
  },
  card: {
    width: '100%', maxWidth: 420,
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-strong)',
    borderRadius: 20,
    padding: '36px 32px',
    boxShadow: 'var(--shadow-lg)',
    position: 'relative', zIndex: 1,
  },
  logo:     { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 },
  logoIcon: {
    width: 46, height: 46, borderRadius: 13,
    background: 'var(--accent)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 20px var(--accent-glow)',
  },
  logoText: { fontSize: 20, color: 'var(--text-primary)', letterSpacing: '-0.5px' },
  logoSub:  { fontSize: 11, color: 'var(--text-muted)', marginTop: 1 },
  heading:  { fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' },
  sub:      { fontSize: 13, color: 'var(--text-muted)', marginTop: 4, marginBottom: 22 },
  errorBox: {
    background: 'rgba(248,113,113,.1)', border: '1px solid rgba(248,113,113,.3)',
    borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--red)',
  },
  form:     { display: 'flex', flexDirection: 'column', gap: 16 },
  field:    { display: 'flex', flexDirection: 'column', gap: 6 },
  label:    { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  inputWrap:{ position: 'relative' },
  inputIcon:{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' },
  input:    {
    width: '100%', background: 'var(--bg-elevated)',
    border: '1px solid var(--border)', borderRadius: 8,
    padding: '10px 12px 10px 38px',
    color: 'var(--text-primary)', fontSize: 14, outline: 'none',
  },
  eyeBtn:   {
    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex',
  },
  btn: {
    width: '100%', padding: '11px',
    background: 'var(--accent)', border: 'none', borderRadius: 9,
    color: '#fff', fontSize: 15, fontWeight: 700,
    cursor: 'pointer', marginTop: 6,
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    boxShadow: '0 4px 14px var(--accent-glow)',
  },
  demoSection: { marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)' },
  demoLabel:   { fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 10, textAlign: 'center' },
  demoGrid:    { display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center' },
  demoBtn: {
    padding: '5px 14px',
    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
    color: 'var(--text-secondary)', fontSize: 12, borderRadius: 99,
    cursor: 'pointer',
  },
};
