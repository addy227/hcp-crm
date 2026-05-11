import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { sendChatMessage, addUserMessage, resetChat } from '../store/chatSlice';
import { fetchInteractions } from '../store/interactionsSlice';

const CHIPS = [
  "Met Dr. Sarah Chen at Memorial Hospital today. Discussed Cardivex dosing for 45 mins. Positive — she was receptive. Shared Phase 3 trial brochure.",
  "Change the HCP name to Dr. John Patel and sentiment to negative.",
  "Schedule a follow-up for next Monday. Next steps: send efficacy data.",
  "Generate a call plan for Dr. Sarah Chen focusing on Cardivex.",
];

const today = () => new Date().toISOString().split('T')[0];
const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
};

function flash(el) {
  if (!el) return;
  el.style.transition = 'background 0.15s ease';
  el.style.background = '#dbeafe';
  setTimeout(() => { el.style.background = ''; }, 1200);
}

export default function ChatLogger() {
  const dispatch = useDispatch();
  const hcps = useSelector(s => s.hcps.items);
  const { messages, status, sessionId, lastAction } = useSelector(s => s.chat);
  const [input, setInput] = useState('');
  const [selectedHCP, setSelectedHCP] = useState('');
  const [form, setForm] = useState({
    hcp_name: '', interaction_type: '', date: today(), time: nowTime(),
    attendees: '', topics_discussed: '', sentiment: '',
    key_topics: [], materials_shared: [], products_discussed: [],
    next_steps: '', follow_up_date: '', duration_minutes: '',
  });
  const messagesEndRef = useRef(null);
  const formRefs = useRef({});

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (lastAction === 'interaction_logged') dispatch(fetchInteractions());
  }, [lastAction, dispatch]);

  const applyToForm = useCallback((data) => {
    setForm(prev => {
      const next = { ...prev };
      const flashField = (id) => setTimeout(() => flash(formRefs.current[id]), 50);

      // hcp_name — also populated from summary field in DB result
      if (data.hcp_name !== undefined) { next.hcp_name = data.hcp_name; flashField('hcp_name'); }

      if (data.interaction_type !== undefined) { next.interaction_type = data.interaction_type; flashField('interaction_type'); }

      if (data.date !== undefined) { next.date = data.date === 'today' ? today() : data.date; flashField('date'); }
      if (data.time !== undefined) { next.time = data.time; flashField('time'); }
      if (data.attendees !== undefined) { next.attendees = data.attendees; flashField('attendees'); }

      // topics_discussed or raw_notes both map to the Topics field
      if (data.topics_discussed !== undefined) { next.topics_discussed = data.topics_discussed; flashField('topics_discussed'); }
      else if (data.raw_notes !== undefined) { next.topics_discussed = data.raw_notes; flashField('topics_discussed'); }

      if (data.sentiment !== undefined) { next.sentiment = data.sentiment; flashField('sentiment'); }

      // key_topics from either tool input or DB result
      if (data.key_topics !== undefined && Array.isArray(data.key_topics) && data.key_topics.length) {
        next.key_topics = data.key_topics; flashField('key_topics');
      }

      if (data.materials_shared !== undefined) { next.materials_shared = data.materials_shared; flashField('materials_shared'); }

      // products_discussed — handle both array and comma-separated string
      if (data.products_discussed !== undefined) {
        next.products_discussed = Array.isArray(data.products_discussed)
          ? data.products_discussed
          : data.products_discussed.split(',').map(p => p.trim()).filter(Boolean);
        flashField('products_discussed');
      }

      if (data.next_steps !== undefined) { next.next_steps = data.next_steps; flashField('next_steps'); }
      if (data.follow_up_date !== undefined) { next.follow_up_date = data.follow_up_date; flashField('follow_up_date'); }
      if (data.duration_minutes !== undefined) { next.duration_minutes = data.duration_minutes; flashField('duration_minutes'); }

      return next;
    });
  }, []);

  const handleSend = async () => {
    if (!input.trim() || status === 'loading') return;
    const msg = input.trim();
    setInput('');
    dispatch(addUserMessage(msg));
    const result = await dispatch(sendChatMessage({
      message: msg, sessionId,
      hcpId: selectedHCP ? parseInt(selectedHCP) : null,
      context: { formState: form },
    }));
    if (result?.payload?.extracted_data) {
      applyToForm(result.payload.extracted_data);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const setSentiment = (val) => setForm(prev => ({ ...prev, sentiment: val }));

  const ref = (key) => (el) => { formRefs.current[key] = el; };

  const fieldStyle = {
    fontSize: 13, padding: '7px 10px',
    borderRadius: 8, border: '0.5px solid #d1d5db',
    background: '#fff', color: '#111827',
    outline: 'none', width: '100%', fontFamily: 'Inter, sans-serif',
    transition: 'border-color 0.15s, background 0.15s',
  };

  const labelStyle = {
    fontSize: 11, fontWeight: 500, color: '#6b7280',
    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4, display: 'block',
  };

  const sBtn = (val) => ({
    flex: 1, padding: '6px 4px', borderRadius: 7,
    border: '0.5px solid',
    cursor: 'pointer', fontSize: 12, fontWeight: 500, textAlign: 'center',
    transition: 'all 0.15s',
    ...(form.sentiment === val
      ? val === 'positive' ? { background: '#dcfce7', borderColor: '#22c55e', color: '#15803d' }
      : val === 'neutral'  ? { background: '#fef9c3', borderColor: '#eab308', color: '#854d0e' }
                           : { background: '#fee2e2', borderColor: '#ef4444', color: '#991b1b' }
      : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }),
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', height: '100%', border: '0.5px solid #e5e7eb', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>

      {/* LEFT — Form */}
      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRight: '0.5px solid #e5e7eb' }}>
        <div style={{ padding: '13px 20px', borderBottom: '0.5px solid #e5e7eb', background: '#f9fafb', flexShrink: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>Interaction details</div>
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>Filled automatically by AI assistant — or edit manually</div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

          {/* Section: HCP & info */}
          <SectionTitle>HCP &amp; interaction info</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Field label="HCP name">
              <input ref={ref('hcp_name')} style={fieldStyle} value={form.hcp_name} onChange={e => setForm(p => ({...p, hcp_name: e.target.value}))} placeholder="Search or select HCP..." />
            </Field>
            <Field label="Interaction type">
              <select ref={ref('interaction_type')} style={fieldStyle} value={form.interaction_type} onChange={e => setForm(p => ({...p, interaction_type: e.target.value}))}>
                <option value="">— select —</option>
                <option>Meeting</option><option>Phone call</option>
                <option>Email</option><option>Virtual</option><option>Conference</option>
              </select>
            </Field>
            <Field label="Date">
              <input ref={ref('date')} style={fieldStyle} type="date" value={form.date} onChange={e => setForm(p => ({...p, date: e.target.value}))} />
            </Field>
            <Field label="Time">
              <input ref={ref('time')} style={fieldStyle} type="time" value={form.time} onChange={e => setForm(p => ({...p, time: e.target.value}))} />
            </Field>
            <Field label="Attendees" full>
              <input ref={ref('attendees')} style={fieldStyle} value={form.attendees} onChange={e => setForm(p => ({...p, attendees: e.target.value}))} placeholder="Enter names or search..." />
            </Field>
          </div>

          {/* Section: Discussion */}
          <SectionTitle>Discussion</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
            <Field label="Topics discussed">
              <textarea ref={ref('topics_discussed')} style={{...fieldStyle, resize: 'vertical'}} rows={4} value={form.topics_discussed} onChange={e => setForm(p => ({...p, topics_discussed: e.target.value}))} placeholder="Enter key discussion points..." />
              <span style={{ fontSize: 12, color: '#2563eb', cursor: 'pointer', marginTop: 5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                🎤 Summarize from voice note (requires consent)
              </span>
            </Field>
            <Field label="Key topics (AI extracted)">
              <div ref={ref('key_topics')} style={{ display: 'flex', flexWrap: 'wrap', gap: 5, minHeight: 28, alignItems: 'center', padding: '4px 0' }}>
                {form.key_topics.length ? form.key_topics.map(t => <Tag key={t}>{t}</Tag>) : <span style={{ fontSize: 12, color: '#9ca3af' }}>—</span>}
              </div>
            </Field>
            <Field label="Sentiment">
              <div ref={ref('sentiment')} style={{ display: 'flex', gap: 6 }}>
                {['positive','neutral','negative'].map(v => (
                  <button key={v} style={sBtn(v)} onClick={() => setSentiment(v)}>
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {/* Section: Materials */}
          <SectionTitle>Materials shared / samples distributed</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
            <Field label="Materials shared">
              <div ref={ref('materials_shared')} style={{ border: '0.5px solid #e5e7eb', borderRadius: 8, padding: 10, minHeight: 48 }}>
                {form.materials_shared.length
                  ? form.materials_shared.map(m => (
                    <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', fontSize: 13, color: '#111827' }}>
                      📄 {m}
                    </div>
                  ))
                  : <span style={{ fontSize: 12, color: '#9ca3af' }}>No materials added.</span>
                }
              </div>
              <button style={{ marginTop: 7, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', border: '0.5px solid #d1d5db', borderRadius: 7, background: 'transparent', fontSize: 12, color: '#6b7280', cursor: 'pointer' }}>
                🔍 Search / add
              </button>
            </Field>
            <Field label="Products discussed">
              <div ref={ref('products_discussed')} style={{ display: 'flex', flexWrap: 'wrap', gap: 5, minHeight: 28, alignItems: 'center', padding: '4px 0' }}>
                {form.products_discussed.length ? form.products_discussed.map(p => <Tag key={p}>{p}</Tag>) : <span style={{ fontSize: 12, color: '#9ca3af' }}>—</span>}
              </div>
            </Field>
          </div>

          {/* Section: Follow-up */}
          <SectionTitle>Follow-up</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Field label="Next steps" full>
              <textarea ref={ref('next_steps')} style={{...fieldStyle, resize: 'vertical'}} rows={2} value={form.next_steps} onChange={e => setForm(p => ({...p, next_steps: e.target.value}))} placeholder="Planned follow-up actions..." />
            </Field>
            <Field label="Follow-up date">
              <input ref={ref('follow_up_date')} style={fieldStyle} type="date" value={form.follow_up_date} onChange={e => setForm(p => ({...p, follow_up_date: e.target.value}))} />
            </Field>
            <Field label="Duration (min)">
              <input ref={ref('duration_minutes')} style={fieldStyle} type="number" min="1" value={form.duration_minutes} onChange={e => setForm(p => ({...p, duration_minutes: e.target.value}))} placeholder="30" />
            </Field>
          </div>
        </div>

        {/* Save bar */}
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid #e5e7eb', display: 'flex', gap: 8, flexShrink: 0 }}>
          <button onClick={() => setForm({ hcp_name:'', interaction_type:'', date: today(), time: nowTime(), attendees:'', topics_discussed:'', sentiment:'', key_topics:[], materials_shared:[], products_discussed:[], next_steps:'', follow_up_date:'', duration_minutes:'' })} style={{ padding: '8px 16px', background: 'transparent', border: '0.5px solid #d1d5db', borderRadius: 8, fontSize: 13, color: '#6b7280', cursor: 'pointer' }}>
            Clear
          </button>
          <button style={{ flex: 1, padding: 9, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
            💾 Save interaction
          </button>
        </div>
      </div>

      {/* RIGHT — Chat */}
      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f9fafb' }}>
        {/* Chat header */}
        <div style={{ padding: '11px 16px', borderBottom: '0.5px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, background: '#fff' }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#fff', flexShrink: 0 }}>🤖</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>AI assistant</div>
            <div style={{ fontSize: 11, color: '#6b7280' }}>LangGraph · llama-3.3-70b-versatile</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#16a34a' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
            Online
          </div>
        </div>

        {/* HCP context selector */}
        <div style={{ padding: '8px 12px', borderBottom: '0.5px solid #e5e7eb', background: '#fff', flexShrink: 0 }}>
          <select value={selectedHCP} onChange={e => setSelectedHCP(e.target.value)} style={{ width: '100%', fontSize: 12, padding: '5px 8px', border: '0.5px solid #d1d5db', borderRadius: 7, background: '#fff', color: '#374151' }}>
            <option value="">No specific HCP context</option>
            {hcps.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.length === 0 && (
            <div style={{ background: '#eff6ff', border: '0.5px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#1e40af', lineHeight: 1.5 }}>
              Log interaction details here (e.g., "Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure") or ask for help.
            </div>
          )}
          {messages.map((msg, i) => <ChatBubble key={i} msg={msg} />)}
          {status === 'loading' && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '0 12px 8px', flexShrink: 0 }}>
          {CHIPS.map((c, i) => (
            <button key={i} onClick={() => setInput(c)} style={{ padding: '3px 9px', borderRadius: 20, border: '0.5px solid #d1d5db', background: '#fff', fontSize: 11, color: '#6b7280', cursor: 'pointer' }}>
              {['Try: met Dr. Chen','Edit fields','Follow-up','Call plan'][i]}
            </button>
          ))}
        </div>

        {/* Input */}
        <div style={{ padding: '10px 12px', borderTop: '0.5px solid #e5e7eb', display: 'flex', gap: 8, alignItems: 'flex-end', flexShrink: 0, background: '#fff' }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Describe interaction..."
            rows={2}
            style={{ flex: 1, fontSize: 13, padding: '7px 10px', borderRadius: 8, border: '0.5px solid #d1d5db', background: '#fff', color: '#111827', outline: 'none', resize: 'none', fontFamily: 'Inter, sans-serif', maxHeight: 80 }}
            disabled={status === 'loading'}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || status === 'loading'}
            style={{ width: 34, height: 34, background: input.trim() ? '#2563eb' : '#d1d5db', border: 'none', borderRadius: 8, cursor: input.trim() ? 'pointer' : 'not-allowed', color: '#fff', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            ↑
          </button>
        </div>

        {/* Clear chat */}
        <div style={{ padding: '0 12px 10px', flexShrink: 0 }}>
          <button onClick={() => dispatch(resetChat())} style={{ width: '100%', padding: '6px', background: 'transparent', border: '0.5px solid #e5e7eb', borderRadius: 8, fontSize: 11, color: '#9ca3af', cursor: 'pointer' }}>
            Clear conversation
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 10, marginTop: 16 }}>
      {children}
    </div>
  );
}

function Field({ label, children, full }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, gridColumn: full ? '1 / -1' : undefined }}>
      <label style={{ fontSize: 11, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      {children}
    </div>
  );
}

function Tag({ children }) {
  return (
    <span style={{ padding: '3px 9px', background: '#dbeafe', color: '#1e40af', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>
      {children}
    </span>
  );
}

function ChatBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', gap: 3, maxWidth: '90%', alignSelf: isUser ? 'flex-end' : 'flex-start' }}>
      <span style={{ fontSize: 10, color: '#9ca3af', padding: '0 3px' }}>{isUser ? 'You' : 'AI assistant'}</span>
      <div style={{
        padding: '9px 12px', borderRadius: isUser ? '12px 12px 3px 12px' : '3px 12px 12px 12px',
        background: isUser ? '#2563eb' : '#fff',
        border: isUser ? 'none' : '0.5px solid #e5e7eb',
        fontSize: 13, lineHeight: 1.5, color: isUser ? '#fff' : '#111827',
        whiteSpace: 'pre-wrap',
      }}>
        {msg.content}
      </div>
      {msg.actionTaken && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#ede9fe', color: '#5b21b6', borderRadius: 20, fontSize: 10, padding: '2px 8px' }}>
          🔧 {msg.actionTaken.replace(/_/g, ' ')}
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
      <span style={{ fontSize: 10, color: '#9ca3af', padding: '0 3px' }}>AI assistant</span>
      <div style={{ padding: '10px 14px', background: '#fff', border: '0.5px solid #e5e7eb', borderRadius: '3px 12px 12px 12px', display: 'flex', gap: 4, alignItems: 'center' }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: '#9ca3af', animation: 'bounce 1.4s infinite', animationDelay: `${i*0.2}s` }} />
        ))}
      </div>
      <style>{`@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}