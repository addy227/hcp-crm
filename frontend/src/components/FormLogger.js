import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { createInteraction } from '../store/interactionsSlice';
import { showNotification } from '../store/uiSlice';

const INTERACTION_TYPES = ['in-person', 'phone', 'email', 'virtual', 'conference'];
const PRODUCTS = ['Cardivex 10mg', 'Oncorel', 'Neurobax', 'Glucostat', 'Immunexol', 'Respiraclear'];
const SENTIMENTS = ['positive', 'neutral', 'negative'];

const EMPTY = {
  hcp_id: '',
  rep_name: '',
  interaction_type: 'in-person',
  duration_minutes: 30,
  location: '',
  products_discussed: [],
  next_steps: '',
  raw_notes: '',
  sentiment: 'neutral',
  follow_up_date: '',
};

export default function FormLogger() {
  const dispatch = useDispatch();
  const hcps = useSelector(s => s.hcps.items);
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const toggleProduct = (product) => {
    setForm(prev => ({
      ...prev,
      products_discussed: prev.products_discussed.includes(product)
        ? prev.products_discussed.filter(p => p !== product)
        : [...prev.products_discussed, product],
    }));
  };

  const handleSubmit = async () => {
    if (!form.hcp_id || !form.rep_name) {
      dispatch(showNotification({ type: 'error', message: 'HCP and Rep Name are required.' }));
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        hcp_id: parseInt(form.hcp_id),
        duration_minutes: parseInt(form.duration_minutes),
        follow_up_date: form.follow_up_date ? new Date(form.follow_up_date).toISOString() : null,
      };
      await dispatch(createInteraction(payload)).unwrap();
      dispatch(showNotification({ type: 'success', message: 'Interaction logged successfully!' }));
      setForm(EMPTY);
    } catch (err) {
      dispatch(showNotification({ type: 'error', message: 'Failed to log interaction.' }));
    }
    setSubmitting(false);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-lg)' }}>
      {/* Left column */}
      <div className="card">
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 'var(--space-lg)', color: 'var(--color-text)' }}>
          Interaction Details
        </div>

        <div className="field-group">
          <label>Healthcare Professional *</label>
          <select name="hcp_id" value={form.hcp_id} onChange={handleChange}>
            <option value="">Select HCP...</option>
            {hcps.map(h => (
              <option key={h.id} value={h.id}>{h.name} — {h.specialty}</option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label>Representative Name *</label>
          <input name="rep_name" value={form.rep_name} onChange={handleChange} placeholder="Your name" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
          <div className="field-group">
            <label>Interaction Type</label>
            <select name="interaction_type" value={form.interaction_type} onChange={handleChange}>
              {INTERACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label>Duration (min)</label>
            <input type="number" name="duration_minutes" value={form.duration_minutes} onChange={handleChange} min={1} />
          </div>
        </div>

        <div className="field-group">
          <label>Location</label>
          <input name="location" value={form.location} onChange={handleChange} placeholder="e.g. HCP Office, Hospital Lobby" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
          <div className="field-group">
            <label>Sentiment</label>
            <select name="sentiment" value={form.sentiment} onChange={handleChange}>
              {SENTIMENTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label>Follow-up Date</label>
            <input type="date" name="follow_up_date" value={form.follow_up_date} onChange={handleChange} />
          </div>
        </div>
      </div>

      {/* Right column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 'var(--space-md)' }}>Products Discussed</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PRODUCTS.map(p => {
              const selected = form.products_discussed.includes(p);
              return (
                <button
                  key={p}
                  onClick={() => toggleProduct(p)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 500,
                    border: selected ? '1px solid var(--color-accent)' : '1px solid var(--color-border)',
                    background: selected ? 'var(--color-accent-glow)' : 'transparent',
                    color: selected ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {selected ? '✓ ' : ''}{p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 'var(--space-md)' }}>Notes & Next Steps</div>
          <div className="field-group">
            <label>Interaction Notes</label>
            <textarea
              name="raw_notes"
              value={form.raw_notes}
              onChange={handleChange}
              placeholder="Describe what was discussed, HCP's response, objections raised..."
              rows={5}
              style={{ resize: 'vertical' }}
            />
          </div>
          <div className="field-group">
            <label>Next Steps</label>
            <textarea
              name="next_steps"
              value={form.next_steps}
              onChange={handleChange}
              placeholder="e.g. Send clinical data on Cardivex, schedule lunch meeting..."
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            width: '100%',
            padding: '12px',
            fontSize: 14,
            fontWeight: 600,
            justifyContent: 'center',
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? 'Logging...' : '✦  Log Interaction'}
        </button>
      </div>
    </div>
  );
}
