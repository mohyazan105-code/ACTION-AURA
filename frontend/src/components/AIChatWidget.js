import React, { useState, useRef, useEffect } from 'react';
import { aiAPI } from '../services/api';
import { Zap, X, Send, Loader2, ChevronDown, Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'Show dashboard summary',
  'List all clients',
  'List paid invoices',
  'Create a client named John Doe with email john@example.com',
  'Create an invoice for Ahmed with 3 items',
];

const formatMessage = (text) => {
  // Bold **text**
  return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>');
};

export default function AIChatWidget() {
  const [open,         setOpen]         = useState(false);
  const [input,        setInput]        = useState('');
  const [messages,     setMessages]     = useState([
    {
      role: 'assistant',
      content: "👋 Hi! I'm **Aura**, your AI assistant. I can help you manage clients, invoices, and more. What would you like to do?",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [history,  setHistory]  = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    try {
      const { data } = await aiAPI.chat(msg, history);

      const assistantMsg = { role: 'assistant', content: data.response, data: data.data, action: data.action };
      setMessages((prev) => [...prev, assistantMsg]);

      // Update conversation history for context
      setHistory((prev) => [
        ...prev,
        { role: 'user',      content: msg },
        { role: 'assistant', content: data.response },
      ].slice(-8));
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `❌ ${err.response?.data?.message || 'Something went wrong. Please try again.'}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <>
      {/* ── Bubble ──────────────────────────────────────────────────────────── */}
      {!open && (
        <button style={styles.bubble} onClick={() => setOpen(true)} title="Open Aura AI">
          <Zap size={22} color="#0b0f1a" />
          <span style={styles.bubbleDot} />
        </button>
      )}

      {/* ── Panel ───────────────────────────────────────────────────────────── */}
      {open && (
        <div style={styles.panel} className="fade-in">
          {/* Header */}
          <div style={styles.panelHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={styles.panelIcon}><Sparkles size={15} color="#0b0f1a" /></div>
              <div>
                <div style={styles.panelTitle}>Aura AI</div>
                <div style={styles.panelSub}>Enterprise Assistant</div>
              </div>
            </div>
            <button style={styles.closeBtn} onClick={() => setOpen(false)}>
              <ChevronDown size={18} />
            </button>
          </div>

          {/* Messages */}
          <div style={styles.messages}>
            {messages.map((msg, i) => (
              <div key={i} style={{ ...styles.msgRow, justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                {msg.role === 'assistant' && (
                  <div style={styles.msgAvatar}><Zap size={11} color="#0b0f1a" /></div>
                )}
                <div style={{
                  ...styles.msgBubble,
                  ...(msg.role === 'user' ? styles.userBubble : styles.aiBubble),
                }}>
                  <span dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />

                  {/* Show compact data preview */}
                  {msg.data && renderDataPreview(msg.data, msg.action)}
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ ...styles.msgRow, justifyContent: 'flex-start' }}>
                <div style={styles.msgAvatar}><Zap size={11} color="#0b0f1a" /></div>
                <div style={{ ...styles.msgBubble, ...styles.aiBubble, ...styles.typingBubble }}>
                  <span style={styles.typingDot} /><span style={styles.typingDot} /><span style={styles.typingDot} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div style={styles.suggestions}>
              {SUGGESTIONS.map((s) => (
                <button key={s} style={styles.suggBtn} onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={styles.inputRow}>
            <textarea
              style={styles.textarea}
              placeholder="Ask Aura anything…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
              disabled={loading}
            />
            <button
              style={{ ...styles.sendBtn, opacity: (!input.trim() || loading) ? 0.4 : 1 }}
              onClick={() => send()}
              disabled={!input.trim() || loading}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function renderDataPreview(data, action) {
  if (!data) return null;

  if (action === 'list_clients' && data.clients) {
    return (
      <div style={previewStyles.box}>
        {data.clients.slice(0, 4).map((c) => (
          <div key={c._id} style={previewStyles.row}>
            <span style={previewStyles.name}>{c.name}</span>
            <span style={{ ...previewStyles.badge, color: c.status === 'active' ? 'var(--green)' : 'var(--text-muted)' }}>
              {c.status}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (action === 'list_invoices' && data.invoices) {
    return (
      <div style={previewStyles.box}>
        {data.invoices.slice(0, 4).map((inv) => (
          <div key={inv._id} style={previewStyles.row}>
            <span style={previewStyles.name}>{inv.invoiceNumber} — {inv.client?.name || '—'}</span>
            <span style={previewStyles.badge}>${inv.total?.toFixed(0)}</span>
          </div>
        ))}
      </div>
    );
  }

  if (action === 'create_client' && data.client) {
    return (
      <div style={{ ...previewStyles.box, borderColor: 'rgba(52,211,153,.3)' }}>
        <div style={previewStyles.row}>
          <span style={previewStyles.name}>{data.client.name}</span>
          <span style={{ ...previewStyles.badge, color: 'var(--green)' }}>Created ✓</span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{data.client.email}</span>
      </div>
    );
  }

  if (action === 'create_invoice' && data.invoice) {
    return (
      <div style={{ ...previewStyles.box, borderColor: 'rgba(79,142,247,.3)' }}>
        <div style={previewStyles.row}>
          <span style={previewStyles.name}>{data.invoice.invoiceNumber}</span>
          <span style={{ ...previewStyles.badge, color: 'var(--accent)' }}>${data.invoice.total?.toFixed(2)}</span>
        </div>
      </div>
    );
  }

  if (action === 'get_dashboard' && data.clientCount !== undefined) {
    return (
      <div style={previewStyles.grid}>
        {[
          { label: 'Clients',  val: data.clientCount },
          { label: 'Invoices', val: data.invoiceCount },
          { label: 'Revenue',  val: `$${Number(data.revenue).toFixed(0)}` },
          { label: 'Users',    val: data.usersCount },
        ].map(({ label, val }) => (
          <div key={label} style={previewStyles.stat}>
            <span style={previewStyles.statVal}>{val}</span>
            <span style={previewStyles.statLabel}>{label}</span>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

const styles = {
  bubble: {
    position: 'fixed', bottom: 28, right: 28, zIndex: 1000,
    width: 54, height: 54, borderRadius: '50%',
    background: 'var(--accent)',
    border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 4px 20px var(--accent-glow)',
    cursor: 'pointer', transition: 'transform .15s',
  },
  bubbleDot: {
    position: 'absolute', top: 8, right: 9,
    width: 9, height: 9, borderRadius: '50%',
    background: 'var(--green)',
    border: '2px solid var(--accent)',
  },
  panel: {
    position: 'fixed', bottom: 24, right: 24, zIndex: 1000,
    width: 360, maxHeight: '80vh',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-strong)',
    borderRadius: 16,
    display: 'flex', flexDirection: 'column',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
  },
  panelHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 16px',
    background: 'var(--bg-elevated)',
    borderBottom: '1px solid var(--border)',
  },
  panelIcon: {
    width: 30, height: 30, borderRadius: 8,
    background: 'var(--accent)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 10px var(--accent-glow)',
  },
  panelTitle:  { fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' },
  panelSub:    { fontSize: 11, color: 'var(--text-muted)' },
  closeBtn:    { background: 'none', border: 'none', color: 'var(--text-secondary)', padding: 4, display: 'flex' },
  messages:    { flex: 1, overflowY: 'auto', padding: '14px 14px 6px', display: 'flex', flexDirection: 'column', gap: 10 },
  msgRow:      { display: 'flex', alignItems: 'flex-end', gap: 7 },
  msgAvatar: {
    width: 24, height: 24, borderRadius: '50%',
    background: 'var(--accent)', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  msgBubble: {
    maxWidth: '82%', padding: '9px 12px', borderRadius: 12,
    fontSize: 13, lineHeight: 1.5,
  },
  aiBubble: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    color: 'var(--text-primary)',
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    background: 'var(--accent)',
    color: '#fff',
    borderBottomRightRadius: 4,
  },
  typingBubble: { display: 'flex', gap: 4, alignItems: 'center', padding: '12px 16px' },
  typingDot: {
    display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
    background: 'var(--text-muted)', animation: 'pulse 1.2s ease infinite',
  },
  suggestions: { padding: '8px 14px', display: 'flex', flexWrap: 'wrap', gap: 6 },
  suggBtn: {
    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
    color: 'var(--text-secondary)', fontSize: 11, padding: '4px 10px',
    borderRadius: 99, cursor: 'pointer',
  },
  inputRow: {
    display: 'flex', alignItems: 'flex-end', gap: 8,
    padding: '10px 12px',
    borderTop: '1px solid var(--border)',
  },
  textarea: {
    flex: 1, background: 'var(--bg-elevated)',
    border: '1px solid var(--border-strong)',
    borderRadius: 8, padding: '8px 12px',
    color: 'var(--text-primary)', fontSize: 13,
    resize: 'none', outline: 'none', lineHeight: 1.5,
    maxHeight: 100, overflowY: 'auto',
  },
  sendBtn: {
    width: 36, height: 36, borderRadius: 8,
    background: 'var(--accent)', border: 'none',
    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, transition: 'opacity .15s',
  },
};

const previewStyles = {
  box: {
    marginTop: 8, padding: '8px 10px',
    background: 'rgba(255,255,255,.04)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    display: 'flex', flexDirection: 'column', gap: 5,
  },
  row:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  name:  { fontSize: 12, color: 'var(--text-secondary)' },
  badge: { fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' },
  grid:  { marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 },
  stat: {
    background: 'rgba(255,255,255,.04)', borderRadius: 7, padding: '7px 10px',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
  },
  statVal:   { fontSize: 16, fontWeight: 700, color: 'var(--accent)', fontFamily: 'var(--font-mono)' },
  statLabel: { fontSize: 10, color: 'var(--text-muted)' },
};
