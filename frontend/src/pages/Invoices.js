import React, { useEffect, useState, useCallback } from 'react';
import { invoicesAPI, clientsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card, Badge, Button, Modal, Field, Input, Select,
  PageHeader, EmptyState, ConfirmDialog, useToast, ToastContainer, Skeleton
} from '../components/UI';
import { FileText, Plus, Trash2, Edit2, Search, PlusCircle, MinusCircle } from 'lucide-react';

const EMPTY_ITEM = { description: '', quantity: 1, unitPrice: 0 };
const EMPTY_FORM = { clientId: '', items: [{ ...EMPTY_ITEM }], taxRate: 0.15, dueDate: '', notes: '', status: 'draft' };

export default function Invoices() {
  const { hasRole } = useAuth();
  const canWrite = hasRole('admin', 'sales_manager', 'accountant');

  const [invoices, setInvoices] = useState([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [status,   setStatus]   = useState('');
  const [page,     setPage]     = useState(1);

  const [clients, setClients] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId,    setEditId]    = useState(null);
  const [form,      setForm]      = useState(EMPTY_FORM);
  const [saving,    setSaving]    = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [delLoading,   setDelLoading]   = useState(false);

  const { toasts, show } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await invoicesAPI.list({ status, page, limit: 15 });
      setInvoices(data.invoices);
      setTotal(data.total);
    } catch { show('Failed to load invoices', 'error'); }
    finally { setLoading(false); }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status]);

  useEffect(() => {
    clientsAPI.list({ limit: 100 })
      .then(({ data }) => setClients(data.clients))
      .catch(console.error);
  }, []);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, dueDate: defaultDue() });
    setEditId(null); setFormError(''); setModalOpen(true);
  };

  const openEdit = (inv) => {
    setForm({
      clientId: inv.client?._id || '',
      items:    inv.items.map((i) => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice })),
      taxRate:  inv.taxRate,
      dueDate:  inv.dueDate ? inv.dueDate.split('T')[0] : '',
      notes:    inv.notes || '',
      status:   inv.status,
    });
    setEditId(inv._id); setFormError(''); setModalOpen(true);
  };

  const defaultDue = () => {
    const d = new Date(); d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  const updateItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: field === 'description' ? val : Number(val) };
    setForm({ ...form, items });
  };

  const addItem    = () => setForm({ ...form, items: [...form.items, { ...EMPTY_ITEM }] });
  const removeItem = (i) => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) });

  const subtotal  = form.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const taxAmount = subtotal * (form.taxRate || 0);
  const totalAmt  = subtotal + taxAmount;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.clientId)             { setFormError('Please select a client.'); return; }
    if (form.items.length === 0)    { setFormError('Add at least one line item.'); return; }
    if (form.items.some((it) => !it.description)) { setFormError('All items need a description.'); return; }

    setSaving(true);
    try {
      if (editId) {
        const { data } = await invoicesAPI.update(editId, form);
        setInvoices((p) => p.map((inv) => inv._id === editId ? data.invoice : inv));
        show('Invoice updated');
      } else {
        await invoicesAPI.create(form);
        load();
        show('Invoice created');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDelLoading(true);
    try {
      await invoicesAPI.delete(deleteTarget._id);
      setInvoices((p) => p.filter((inv) => inv._id !== deleteTarget._id));
      setDeleteTarget(null);
      show('Invoice deleted');
    } catch { show('Delete failed', 'error'); }
    finally { setDelLoading(false); }
  };

  return (
    <div className="fade-in">
      <ToastContainer toasts={toasts} />

      <PageHeader
        title="Invoices"
        subtitle={`${total} total invoices`}
        actions={canWrite && <Button onClick={openCreate}><Plus size={15} />New Invoice</Button>}
      />

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <select style={filterInput} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['draft','sent','paid','overdue','cancelled'].map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <Card style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Invoice #','Client','Items','Subtotal','Tax','Total','Status','Due',''].map((h) => (
                <th key={h} style={th}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {loading
                ? Array(5).fill(0).map((_, i) => <tr key={i}><td colSpan={9} style={td}><Skeleton height={16} /></td></tr>)
                : invoices.length === 0
                  ? <tr><td colSpan={9}><EmptyState icon={FileText} title="No invoices found" /></td></tr>
                  : invoices.map((inv) => (
                    <tr key={inv._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={td}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>{inv.invoiceNumber}</span>
                      </td>
                      <td style={td}><span style={{ fontSize: 13 }}>{inv.client?.name || '—'}</span></td>
                      <td style={td}><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{inv.items?.length} item(s)</span></td>
                      <td style={td}><span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>${inv.subtotal?.toFixed(2)}</span></td>
                      <td style={td}><span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>${inv.taxAmount?.toFixed(2)}</span></td>
                      <td style={td}><span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--green)' }}>${inv.total?.toFixed(2)}</span></td>
                      <td style={td}><Badge status={inv.status} /></td>
                      <td style={td}>
                        {inv.dueDate && (
                          <span style={{ fontSize: 11, color: new Date(inv.dueDate) < new Date() && inv.status !== 'paid' ? 'var(--red)' : 'var(--text-muted)' }}>
                            {new Date(inv.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </td>
                      <td style={{ ...td, textAlign: 'right' }}>
                        {canWrite && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button style={iconBtn} onClick={() => openEdit(inv)}><Edit2 size={14} /></button>
                            <button style={{ ...iconBtn, color: 'var(--red)' }} onClick={() => setDeleteTarget(inv)}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
        {total > 15 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 14, borderTop: '1px solid var(--border)' }}>
            <Button variant="secondary" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>Prev</Button>
            <span style={{ padding: '6px 14px', fontSize: 13, color: 'var(--text-muted)' }}>Page {page}</span>
            <Button variant="secondary" size="sm" onClick={() => setPage((p) => p + 1)} disabled={invoices.length < 15}>Next</Button>
          </div>
        )}
      </Card>

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Invoice' : 'New Invoice'} width={600}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Client" required>
              <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                <option value="">Select a client…</option>
                {clients.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {['draft','sent','paid','overdue','cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Field>
          </div>

          {/* Line items */}
          <Field label="Line Items">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Header row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 80px', gap: 8 }}>
                {['Description','Qty','Unit Price',''].map((h) => (
                  <span key={h} style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              {form.items.map((item, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 36px', gap: 8, alignItems: 'center' }}>
                  <Input value={item.description} onChange={(e) => updateItem(i, 'description', e.target.value)} placeholder="Service description" />
                  <Input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', e.target.value)} />
                  <Input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', e.target.value)} />
                  <button type="button" style={{ ...iconBtn, color: 'var(--red)' }} onClick={() => removeItem(i)} disabled={form.items.length === 1}>
                    <MinusCircle size={16} />
                  </button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={addItem} style={{ alignSelf: 'flex-start' }}>
                <PlusCircle size={14} /> Add Item
              </Button>
            </div>
          </Field>

          {/* Totals preview */}
          <div style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '12px 14px', fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, color: 'var(--text-secondary)' }}>
              <span>Subtotal</span><span style={{ fontFamily: 'var(--font-mono)' }}>${subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, color: 'var(--text-muted)' }}>
              <span>Tax ({((form.taxRate || 0) * 100).toFixed(0)}%)</span><span style={{ fontFamily: 'var(--font-mono)' }}>${taxAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, color: 'var(--green)', borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 5 }}>
              <span>Total</span><span style={{ fontFamily: 'var(--font-mono)' }}>${totalAmt.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Tax Rate">
              <Select value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: parseFloat(e.target.value) })}>
                <option value={0}>0%</option>
                <option value={0.05}>5%</option>
                <option value={0.10}>10%</option>
                <option value={0.15}>15%</option>
                <option value={0.20}>20%</option>
              </Select>
            </Field>
            <Field label="Due Date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
          </div>

          <Field label="Notes">
            <textarea style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, resize: 'vertical', width: '100%', outline: 'none' }}
              value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Payment instructions, notes…" />
          </Field>

          {formError && <span style={{ fontSize: 12, color: 'var(--red)' }}>{formError}</span>}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editId ? 'Save Changes' : 'Create Invoice'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={delLoading}
        title="Delete Invoice"
        message={`Delete invoice ${deleteTarget?.invoiceNumber}? This cannot be undone.`}
      />
    </div>
  );
}

const filterInput = { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' };
const th = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border)' };
const td = { padding: '12px 16px', verticalAlign: 'middle' };
const iconBtn = { background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 5, borderRadius: 6, display: 'flex', alignItems: 'center' };
