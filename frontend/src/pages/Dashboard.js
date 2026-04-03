import React, { useEffect, useState } from 'react';
import { dashboardAPI } from '../services/api';
import { MetricCard, Card, Badge, Skeleton, PageHeader } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  Users, Building2, FileText, DollarSign,
  TrendingUp, AlertCircle, Clock, CheckCircle2
} from 'lucide-react';

const PIE_COLORS = {
  paid:      '#34d399',
  sent:      '#4f8ef7',
  draft:     '#4d6080',
  overdue:   '#f87171',
  cancelled: '#6b7280',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color || 'var(--accent)', fontWeight: 600 }}>
          {p.name}: {p.name === 'revenue' ? `$${Number(p.value).toFixed(0)}` : p.value}
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="fade-in">
      <PageHeader
        title={`${greeting()}, ${user?.name?.split(' ')[0]} 👋`}
        subtitle="Here's what's happening across your business today."
      />

      {/* ── Metric cards ─────────────────────────────────────────────────── */}
      <div style={grid(4)}>
        {loading ? Array(4).fill(0).map((_, i) => (
          <Card key={i} style={{ padding: 22 }}>
            <Skeleton height={12} width="60%" style={{ marginBottom: 14 }} />
            <Skeleton height={28} width="40%" />
          </Card>
        )) : (<>
          <MetricCard label="Total Revenue"   value={`$${Number(m.totalRevenue||0).toLocaleString()}`}  icon={DollarSign}  color="var(--accent)" change={m.revenueGrowth} />
          <MetricCard label="Total Clients"   value={m.totalClients || 0}   icon={Building2}  color="var(--green)" />
          <MetricCard label="Total Invoices"  value={m.totalInvoices || 0}  icon={FileText}   color="var(--purple)" />
          <MetricCard label="Team Members"    value={m.totalUsers || 0}     icon={Users}      color="var(--cyan)" />
        </>)}
      </div>

      {/* ── Status + quick stats ──────────────────────────────────────────── */}
      <div style={{ ...grid(4), marginTop: 14 }}>
        {[
          { label: 'Paid Invoices',    val: m.paidInvoices || 0,    icon: CheckCircle2, color: 'var(--green)' },
          { label: 'Overdue',          val: m.overdueInvoices || 0, icon: AlertCircle,  color: 'var(--red)' },
          { label: 'This Month Rev',   val: `$${Number(m.monthRevenue||0).toLocaleString()}`, icon: TrendingUp, color: 'var(--accent)' },
          { label: 'Pending Invoices', val: (m.totalInvoices||0) - (m.paidInvoices||0) - (m.overdueInvoices||0), icon: Clock, color: 'var(--yellow)' },
        ].map(({ label, val, icon: Icon, color }) => (
          <Card key={label} style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={18} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{loading ? '—' : val}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Charts ───────────────────────────────────────────────────────── */}
      <div style={{ ...grid(2), marginTop: 20 }}>
        {/* Revenue trend */}
        <Card style={{ padding: '20px 22px' }}>
          <div style={chartTitle}>Revenue Trend (6 months)</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data?.monthlyTrend || []}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#4f8ef7" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="revenue" name="revenue" stroke="#4f8ef7" strokeWidth={2} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Invoice status pie */}
        <Card style={{ padding: '20px 22px' }}>
          <div style={chartTitle}>Invoice Status Breakdown</div>
          {loading ? <Skeleton height={200} style={{ borderRadius: 8 }} /> : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, height: 200 }}>
              <ResponsiveContainer width="55%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.statusBreakdown || []}
                    dataKey="count"
                    nameKey="_id"
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={80}
                    paddingAngle={3}
                  >
                    {(data?.statusBreakdown || []).map((entry) => (
                      <Cell key={entry._id} fill={PIE_COLORS[entry._id] || '#4d6080'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(data?.statusBreakdown || []).map((s) => (
                  <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: PIE_COLORS[s._id] || '#4d6080', flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{s._id}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginLeft: 'auto' }}>{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── Recent activity ───────────────────────────────────────────────── */}
      <div style={{ ...grid(2), marginTop: 20 }}>
        {/* Recent invoices */}
        <Card style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Recent Invoices</span>
          </div>
          <div>
            {loading
              ? Array(4).fill(0).map((_, i) => <div key={i} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}><Skeleton height={14} /></div>)
              : (data?.recentInvoices || []).map((inv) => (
                <div key={inv._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{inv.invoiceNumber}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{inv.client?.name || '—'}</div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Badge status={inv.status} />
                    <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>${inv.total?.toFixed(0)}</span>
                  </div>
                </div>
              ))
            }
          </div>
        </Card>

        {/* Recent clients */}
        <Card style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Recent Clients</span>
          </div>
          <div>
            {loading
              ? Array(4).fill(0).map((_, i) => <div key={i} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}><Skeleton height={14} /></div>)
              : (data?.recentClients || []).map((c) => (
                <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'var(--accent)' }}>
                      {c.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.company || c.email}</div>
                    </div>
                  </div>
                  <Badge status={c.status} />
                </div>
              ))
            }
          </div>
        </Card>
      </div>
    </div>
  );
}

const grid = (cols) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${cols}, 1fr)`,
  gap: 14,
});

const chartTitle = {
  fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)',
  marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.5px',
};
