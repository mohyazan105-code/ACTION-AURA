import React, { useEffect, useState } from 'react';
import { usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card, Badge, Button, Modal, Field, Input, Select,
  PageHeader, EmptyState, ConfirmDialog, useToast, ToastContainer, Skeleton
} from '../components/UI';
import { Users, Plus, Edit2, Trash2, Shield } from 'lucide-react';

const ROLES = ['admin', 'sales_manager', 'accountant', 'customer_support', 'operations_manager'];
const EMPTY_FORM = { name: '', email: '', password: '', role: 'customer_support', department: '' };

export default function UsersPage() {
  const { user: me, hasRole } = useAuth();
  const isAdmin = hasRole('admin');

  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [editId,  setEditId]  = useState(null);
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [saving,  setSaving]  = useState(false);
  const [formErr, setFormErr] = useState('');
  const [delTarget, setDelTarget] = useState(null);
  const [delLoading,setDelLoading]= useState(false);

  const { toasts, show } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.list();
      setUsers(data.users);
    } catch { show('Failed to load users', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setFormErr(''); setModal(true); };
  const openEdit   = (u) => { setForm({ name: u.name, email: u.email, password: '', role: u.role, department: u.department || '' }); setEditId(u._id); setFormErr(''); setModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) { setFormErr('Name and email are required.'); return; }
    if (!editId && !form.password) { setFormErr('Password is required for new users.'); return; }
    setSaving(true);
    try {
      if (editId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        const { data } = await usersAPI.update(editId, payload);
        setUsers((p) => p.map((u) => u._id === editId ? data.user : u));
        show('User updated');
      } else {
        await usersAPI.create(form);
        load();
        show('User created');
      }
      setModal(false);
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDelLoading(true);
    try {
      await usersAPI.delete(delTarget._id);
      setUsers((p) => p.filter((u) => u._id !== delTarget._id));
      setDelTarget(null);
      show('User deleted');
    } catch (err) { show(err.response?.data?.message || 'Delete failed', 'error'); }
    finally { setDelLoading(false); }
  };

  return (
    <div className="fade-in">
      <ToastContainer toasts={toasts} />

      <PageHeader
        title="Team Members"
        subtitle={`${users.length} users`}
        actions={isAdmin && <Button onClick={openCreate}><Plus size={15} />Add User</Button>}
      />

      <Card style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['User','Email','Role','Department','Status','Last Login',''].map((h) => (
                <th key={h} style={th}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {loading
                ? Array(4).fill(0).map((_, i) => <tr key={i}><td colSpan={7} style={td}><Skeleton height={16} /></td></tr>)
                : users.length === 0
                  ? <tr><td colSpan={7}><EmptyState icon={Users} title="No users found" /></td></tr>
                  : users.map((u) => (
                    <tr key={u._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div>
                            {u._id === me?._id && <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 700 }}>YOU</span>}
                          </div>
                        </div>
                      </td>
                      <td style={td}><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.email}</span></td>
                      <td style={td}><Badge status={u.role} /></td>
                      <td style={td}><span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{u.department || '—'}</span></td>
                      <td style={td}>
                        <span style={{ fontSize: 11, color: u.isActive ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                          {u.isActive ? '● Active' : '○ Inactive'}
                        </span>
                      </td>
                      <td style={td}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: 'right' }}>
                        {isAdmin && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button style={iconBtn} onClick={() => openEdit(u)}><Edit2 size={14} /></button>
                            <button style={{ ...iconBtn, color: 'var(--red)' }} onClick={() => setDelTarget(u)} disabled={u._id === me?._id}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </Card>

      {/* Role permission table */}
      <div style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: 'var(--text-secondary)' }}>
          <Shield size={16} style={{ verticalAlign: 'middle', marginRight: 7 }} />
          Role Permissions
        </h2>
        <Card style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Role', 'Dashboard', 'Clients', 'Invoices', 'Users', 'Reports'].map((h) => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { role: 'admin',              d:1, c:1, i:1, u:1, r:1 },
                { role: 'sales_manager',      d:1, c:1, i:1, u:0, r:0 },
                { role: 'accountant',         d:1, c:0, i:1, u:0, r:1 },
                { role: 'customer_support',   d:0, c:1, i:0, u:0, r:0 },
                { role: 'operations_manager', d:1, c:1, i:1, u:0, r:1 },
              ].map((r) => (
                <tr key={r.role} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={td}><Badge status={r.role} /></td>
                  {[r.d, r.c, r.i, r.u, r.r].map((v, i) => (
                    <td key={i} style={td}>{v ? '✅' : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit User' : 'New User'}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Full Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jane Smith" /></Field>
            <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@company.com" /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label={editId ? 'New Password (optional)' : 'Password'} required={!editId}>
              <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
            </Field>
            <Field label="Department">
              <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Sales, IT, Finance…" />
            </Field>
          </div>
          <Field label="Role" required>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
            </Select>
          </Field>
          {formErr && <span style={{ fontSize: 12, color: 'var(--red)' }}>{formErr}</span>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" type="button" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editId ? 'Save Changes' : 'Create User'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        loading={delLoading}
        title="Delete User"
        message={`Delete "${delTarget?.name}"? They will lose all access immediately.`}
      />
    </div>
  );
}

const th = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' };
const td = { padding: '12px 16px', verticalAlign: 'middle' };
const iconBtn = { background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 5, borderRadius: 6, display: 'flex', alignItems: 'center' };
