import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle, Info, Loader2 } from 'lucide-react';

// ── Card ──────────────────────────────────────────────────────────────────────
export function Card({ children, style, className }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', ...style }} className={className}>
      {children}
    </div>
  );
}

// ── Metric card ───────────────────────────────────────────────────────────────
export function MetricCard({ label, value, icon: Icon, color = 'var(--accent)', change, subtitle }) {
  const positive = parseFloat(change) > 0;
  return (
    <Card style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -10, right: -10, width: 70, height: 70, borderRadius: '50%', background: color, opacity: 0.08 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{label}</span>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={16} color={color} />
        </div>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', letterSpacing: '-1px' }}>
        {value}
      </div>
      {(change !== undefined || subtitle) && (
        <div style={{ marginTop: 6, fontSize: 12, color: change !== undefined ? (positive ? 'var(--green)' : 'var(--red)') : 'var(--text-muted)' }}>
          {change !== undefined && <span>{positive ? '▲' : '▼'} {Math.abs(change)}% vs last month</span>}
          {subtitle && <span style={{ color: 'var(--text-muted)' }}>{subtitle}</span>}
        </div>
      )}
    </Card>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  active:    { bg: 'rgba(52,211,153,.15)',  text: '#34d399' },
  inactive:  { bg: 'rgba(156,163,175,.15)', text: '#9ca3af' },
  prospect:  { bg: 'rgba(167,139,250,.15)', text: '#a78bfa' },
  paid:      { bg: 'rgba(52,211,153,.15)',  text: '#34d399' },
  sent:      { bg: 'rgba(79,142,247,.15)',  text: '#4f8ef7' },
  draft:     { bg: 'rgba(156,163,175,.15)', text: '#9ca3af' },
  overdue:   { bg: 'rgba(248,113,113,.15)', text: '#f87171' },
  cancelled: { bg: 'rgba(156,163,175,.15)', text: '#6b7280' },
  admin:              { bg: 'rgba(79,142,247,.15)',  text: '#4f8ef7' },
  sales_manager:      { bg: 'rgba(52,211,153,.15)',  text: '#34d399' },
  accountant:         { bg: 'rgba(251,191,36,.15)',  text: '#fbbf24' },
  customer_support:   { bg: 'rgba(167,139,250,.15)', text: '#a78bfa' },
  operations_manager: { bg: 'rgba(34,211,238,.15)',  text: '#22d3ee' },
};

export function Badge({ status }) {
  const colors = STATUS_COLORS[status] || { bg: 'rgba(156,163,175,.15)', text: '#9ca3af' };
  const label  = status?.replace(/_/g, ' ') || '—';
  return (
    <span style={{
      padding: '3px 10px', borderRadius: 99,
      background: colors.bg, color: colors.text,
      fontSize: 11, fontWeight: 700, letterSpacing: '0.3px',
      textTransform: 'capitalize', whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  );
}

// ── Button ────────────────────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', size = 'md', onClick, disabled, loading, style, type = 'button' }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
    fontFamily: 'var(--font-sans)', fontWeight: 600, cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.5 : 1, transition: 'all .15s', border: 'none',
    borderRadius: 'var(--radius-sm)', whiteSpace: 'nowrap',
  };
  const sizes  = { sm: { padding: '6px 13px', fontSize: 12 }, md: { padding: '9px 18px', fontSize: 13 }, lg: { padding: '12px 24px', fontSize: 14 } };
  const variants = {
    primary:  { background: 'var(--accent)',      color: '#fff' },
    secondary:{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border)' },
    danger:   { background: 'rgba(248,113,113,.15)', color: 'var(--red)', border: '1px solid rgba(248,113,113,.3)' },
    ghost:    { background: 'none', color: 'var(--text-secondary)' },
  };
  return (
    <button type={type} style={{ ...base, ...sizes[size], ...variants[variant], ...style }} onClick={onClick} disabled={disabled || loading}>
      {loading && <Loader2 size={14} className="spin" />}
      {children}
    </button>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, width = 520 }) {
  if (!open) return null;
  return (
    <div style={modalStyles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ ...modalStyles.panel, width }} className="fade-in">
        <div style={modalStyles.header}>
          <span style={modalStyles.title}>{title}</span>
          <button style={modalStyles.close} onClick={onClose}><X size={18} /></button>
        </div>
        <div style={modalStyles.body}>{children}</div>
      </div>
    </div>
  );
}
const modalStyles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
  panel:   { background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto', width: '100%', maxWidth: 560 },
  header:  { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px', borderBottom: '1px solid var(--border)' },
  title:   { fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' },
  close:   { background: 'none', border: 'none', color: 'var(--text-secondary)', display: 'flex', cursor: 'pointer' },
  body:    { padding: '20px 22px' },
};

// ── Form Field ────────────────────────────────────────────────────────────────
export function Field({ label, error, children, required }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}{required && <span style={{ color: 'var(--red)', marginLeft: 3 }}>*</span>}
        </label>
      )}
      {children}
      {error && <span style={{ fontSize: 11, color: 'var(--red)' }}>{error}</span>}
    </div>
  );
}

export function Input({ style, ...props }) {
  return (
    <input style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)', padding: '9px 12px',
      color: 'var(--text-primary)', fontSize: 13, outline: 'none', width: '100%',
      ...style,
    }} {...props} />
  );
}

export function Select({ style, children, ...props }) {
  return (
    <select style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)', padding: '9px 12px',
      color: 'var(--text-primary)', fontSize: 13, outline: 'none', width: '100%',
      ...style,
    }} {...props}>
      {children}
    </select>
  );
}

// ── Page Header ───────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', gap: 12, textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {Icon && <Icon size={24} color="var(--text-muted)" />}
      </div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }}>{title}</div>
        {description && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{description}</div>}
      </div>
      {action}
    </div>
  );
}

// ── Toast (simple) ────────────────────────────────────────────────────────────
export function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = (message, type = 'success') => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  };
  return { toasts, show };
}

export function ToastContainer({ toasts }) {
  const icons = { success: CheckCircle, error: AlertCircle, info: Info };
  const colors = { success: 'var(--green)', error: 'var(--red)', info: 'var(--accent)' };
  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info;
        return (
          <div key={t.id} className="fade-in" style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg-elevated)', border: `1px solid ${colors[t.type]}40`, borderRadius: 'var(--radius-md)', padding: '11px 16px', boxShadow: 'var(--shadow-md)', maxWidth: 340, fontSize: 13 }}>
            <Icon size={16} color={colors[t.type]} style={{ flexShrink: 0 }} />
            <span style={{ color: 'var(--text-primary)' }}>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Skeleton loader ───────────────────────────────────────────────────────────
export function Skeleton({ height = 16, width = '100%', style }) {
  return (
    <div style={{
      height, width, borderRadius: 6,
      background: 'linear-gradient(90deg, var(--bg-elevated) 25%, var(--bg-hover) 50%, var(--bg-elevated) 75%)',
      backgroundSize: '200% auto',
      animation: 'shimmer 1.5s linear infinite',
      ...style,
    }} />
  );
}

// ── Confirm dialog ────────────────────────────────────────────────────────────
export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={400}>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>{message}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>Delete</Button>
      </div>
    </Modal>
  );
}
