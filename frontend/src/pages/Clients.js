import React, { useEffect, useState, useCallback } from 'react';
import { clientsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card, Badge, Button, Modal, Field, Input, Select,
  PageHeader, EmptyState, ConfirmDialog, useToast, ToastContainer, Skeleton
} from '../components/UI';
import { Building2, Plus, Search, Edit2, Trash2, Mail, Phone, Globe } from 'lucide-react';

const EMPTY_FORM = { name: '', email: '', phone: '', company: '', status: 'active', notes: '', address: { city: '', country: '' } };

export default function Clients() {
  const { hasRole } = useAuth();
  const canWrite    = hasRole('admin', 'sales_manager');

  const [clients,  setClients]  = useState([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [status,   setStatus]   = useState('');
  const [page,     setPage]     = useState(1);

  const [modalOpen,   setModalOpen]   = useState(false);
  const [deleteTarget,setDeleteTarget]= useState(null);
  const [delLoading,  setDelLoading]  = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [form,        setForm]        = useState(EMPTY_FORM);
  const [editId,      setEditId]      = useState(null);
  const [formError,   setFormError]   = useState('');

  const { toasts, show } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await clientsAPI.list({ search, status, page, limit: 15 });
      setClients(data.clients);
      setTotal(data.total);
    } catch { show('Failed to load clients', 'error'); }
    finally { setLoading(false); }
  }, [search, status, page]);

  useEffect(() => { load(); }, [load]);

  // Debounce search
  useEffect(() => { setPage(1); }, [search, status]);

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setFormError(''); setModalOpen(true); };
  const openEdit   = (c)  => { setForm({ ...c, address: c.address || { city: '', country: '' } }); setEditId(c._id); setFormError(''); setModalOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) { setFormError('Name and email are required.'); return; }
    setSaving(true);
    try {
      if (editId) {
        const { data } = await clientsAPI.update(editId, form);
        setClients((p) => p.map((c) => c._id === editId ? data.client : c));
        show('Client updated');
      } else {
        await clientsAPI.create(form);
        load();
        show('Client created');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDelLoading(true);
    try {
      await clientsAPI.delete(deleteTarget._id);
      setClients((p) => p.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
      show('Client deleted');
    } catch { show('Delete failed', 'error'); }
    finally { setDelLoading(false); }
  };

  const setAddr = (k, v) => setForm((p) => ({ ...p, address: { ...p.address, [k]: v } }));

  return (
    <div className="fade-in">
      <ToastContainer toasts={toasts} />

      <PageHeader
        title="Clients"
        subtitle={`${total} total clients`}
        actions={canWrite && <Button onClick={openCreate}><Plus size={15} />New Client</Button>}
      />

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            style={{ ...filterInput, paddingLeft: 34 }}
            placeholder="Search name, email, company…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select style={filterInput} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="prospect">Prospect</option>
        </select>
      </div>

      {/* Table */}
      <Card style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                {['Client', 'Company', 'Contact', 'Location', 'Revenue', 'Status', ''].map((h) => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array(6).fill(0).map((_, i) => (
                  <tr key={i}><td colSpan={7} style={td}><Skeleton height={16} /></td></tr>
                ))
                : clients.length === 0
                  ? <tr><td colSpan={7}><EmptyState icon={Building2} title="No clients found" description="Try adjusting your search filters." /></td></tr>
                  : clients.map((c) => (
                    <tr key={c._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>
                            {c.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={td}><span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{c.company || '—'}</span></td>
                      <td style={td}>
                        {c.phone && <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}><Phone size={11} />{c.phone}</div>}
                      </td>
                      <td style={td}>
                        {c.address?.city && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                            <Globe size={11} />{c.address.city}, {c.address.country}
                          </div>
                        )}
                      </td>
                      <td style={td}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>
                          ${Number(c.totalRevenue || 0).toLocaleString()}
                        </span>
                      </td>
                      <td style={td}><Badge status={c.status} /></td>
                      <td style={{ ...td, textAlign: 'right' }}>
                        {canWrite && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button style={iconBtn} onClick={() => openEdit(c)}><Edit2 size={14} /></button>
                            <button style={{ ...iconBtn, color: 'var(--red)' }} onClick={() => setDeleteTarget(c)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 15 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '14px', borderTop: '1px solid var(--border)' }}>
            <Button variant="secondary" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>Prev</Button>
            <span style={{ padding: '6px 14px', fontSize: 13, color: 'var(--text-muted)' }}>Page {page}</span>
            <Button variant="secondary" size="sm" onClick={() => setPage((p) => p + 1)} disabled={clients.length < 15}>Next</Button>
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Client' : 'New Client'}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Full Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ahmed Hassan" required /></Field>
            <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ahmed@company.com" required /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1-555-0100" /></Field>
            <Field label="Company"><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Acme Corp" /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="City"><Input value={form.address?.city} onChange={(e) => setAddr('city', e.target.value)} placeholder="Dubai" /></Field>
            <Field label="Country"><Input value={form.address?.country} onChange={(e) => setAddr('country', e.target.value)} placeholder="UAE" /></Field>
          </div>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="prospect">Prospect</option>
            </Select>
          </Field>
          <Field label="Notes"><textarea style={{ ...textareaStyle }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any notes about this client…" rows={2} /></Field>
          {formError && <span style={{ fontSize: 12, color: 'var(--red)' }}>{formError}</span>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editId ? 'Save Changes' : 'Create Client'}</Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={delLoading}
        title="Delete Client"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
      />
    </div>
  );
}

const filterInput = {
  background: 'var(--bg-surface)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px',
  color: 'var(--text-primary)', fontSize: 13, outline: 'none',
};
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const th = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' };
const td = { padding: '12px 16px', verticalAlign: 'middle' };
const iconBtn = { background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '5px', borderRadius: 6, display: 'flex', alignItems: 'center' };
const textareaStyle = { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, resize: 'vertical', width: '100%', outline: 'none' };
