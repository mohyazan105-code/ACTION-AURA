import React, { useEffect, useState } from 'react';
import { dashboardAPI } from '../services/api';
import { Card, PageHeader, Skeleton } from '../components/UI';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';
import { BarChart2, TrendingUp, DollarSign, FileText } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {p.dataKey === 'revenue' ? `$${Number(p.value).toLocaleString()}` : p.value}
        </div>
      ))}
    </div>
  );
};

export default function Reports() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};
  const trend = data?.monthlyTrend || [];

  const statusData = (data?.statusBreakdown || []).map((s) => ({
    name:    s._id.charAt(0).toUpperCase() + s._id.slice(1),
    count:   s.count,
    revenue: s.total?.toFixed(0),
  }));

  return (
    <div className="fade-in">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Business intelligence across clients, invoices and revenue"
      />

      {/* KPI summary strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
        {[
          { label: 'Total Revenue', val: `$${Number(m.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, color: 'var(--accent)' },
          { label: 'Avg Invoice',   val: m.totalInvoices ? `$${(m.totalRevenue / m.totalInvoices).toFixed(0)}` : '—', icon: FileText, color: 'var(--purple)' },
          { label: 'Collection Rate', val: m.totalInvoices ? `${((m.paidInvoices / m.totalInvoices) * 100).toFixed(0)}%` : '—', icon: TrendingUp, color: 'var(--green)' },
          { label: 'Overdue Rate',    val: m.totalInvoices ? `${((m.overdueInvoices / m.totalInvoices) * 100).toFixed(0)}%` : '—', icon: BarChart2, color: 'var(--red)' },
        ].map(({ label, val, icon: Icon, color }) => (
          <Card key={label} style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={17} color={color} />
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{loading ? '—' : val}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Revenue trend line chart */}
      <Card style={{ padding: '20px 22px', marginBottom: 20 }}>
        <div style={sectionTitle}>Monthly Revenue Trend</div>
        {loading
          ? <Skeleton height={240} style={{ borderRadius: 8 }} />
          : <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="var(--accent)" strokeWidth={2.5} dot={{ fill: 'var(--accent)', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
        }
      </Card>

      {/* Side by side: invoice volume + status */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card style={{ padding: '20px 22px' }}>
          <div style={sectionTitle}>Invoices per Month</div>
          {loading
            ? <Skeleton height={200} style={{ borderRadius: 8 }} />
            : <ResponsiveContainer width="100%" height={200}>
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="invoices" name="Invoices" fill="var(--purple)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
          }
        </Card>

        <Card style={{ padding: '20px 22px' }}>
          <div style={sectionTitle}>Invoice Status Breakdown</div>
          {loading
            ? <Skeleton height={200} style={{ borderRadius: 8 }} />
            : <ResponsiveContainer width="100%" height={200}>
                <BarChart data={statusData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Count" fill="var(--cyan)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
          }
        </Card>
      </div>

      {/* Revenue by status */}
      <Card style={{ padding: '20px 22px', marginTop: 20 }}>
        <div style={sectionTitle}>Revenue by Invoice Status</div>
        {loading
          ? <Skeleton height={200} style={{ borderRadius: 8 }} />
          : <ResponsiveContainer width="100%" height={200}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="Revenue ($)" fill="var(--green)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
        }
      </Card>
    </div>
  );
}

const sectionTitle = {
  fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)',
  marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.5px',
};
