import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { updateInteraction, deleteInteraction } from '../store/interactionsSlice';
import { showNotification } from '../store/uiSlice';
import { format } from 'date-fns';

export default function InteractionsListPage() {
  const dispatch = useDispatch();
  const interactions = useSelector(s => s.interactions.items);
  const hcps = useSelector(s => s.hcps.items);
  const [editing, setEditing] = useState(null);
  const [editField, setEditField] = useState('');
  const [editValue, setEditValue] = useState('');
  const [filter, setFilter] = useState('');

  const hcpMap = Object.fromEntries(hcps.map(h => [h.id, h]));

  const filtered = interactions.filter(i => {
    if (!filter) return true;
    const hcp = hcpMap[i.hcp_id];
    const searchStr = [hcp?.name, i.rep_name, i.interaction_type, i.sentiment, i.summary].join(' ').toLowerCase();
    return searchStr.includes(filter.toLowerCase());
  });

  const startEdit = (interaction, field) => {
    setEditing(interaction.id);
    setEditField(field);
    const val = interaction[field];
    setEditValue(Array.isArray(val) ? val.join(', ') : (val || ''));
  };

  const saveEdit = async (id) => {
    try {
      await dispatch(updateInteraction({ id, data: { [editField]: editValue } })).unwrap();
      dispatch(showNotification({ type: 'success', message: 'Interaction updated.' }));
    } catch {
      dispatch(showNotification({ type: 'error', message: 'Update failed.' }));
    }
    setEditing(null);
    setEditField('');
    setEditValue('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interaction?')) return;
    await dispatch(deleteInteraction(id)).unwrap();
    dispatch(showNotification({ type: 'success', message: 'Interaction deleted.' }));
  };

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-xl)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Interactions</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>{filtered.length} records</p>
        </div>
        <div style={{ width: 280 }}>
          <input
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Search by HCP, rep, type..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--color-text-muted)' }}>
          No interactions found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          {filtered.map(interaction => {
            const hcp = hcpMap[interaction.hcp_id];
            return (
              <InteractionCard
                key={interaction.id}
                interaction={interaction}
                hcp={hcp}
                editing={editing === interaction.id}
                editField={editField}
                editValue={editValue}
                onEditValue={setEditValue}
                onStartEdit={startEdit}
                onSaveEdit={() => saveEdit(interaction.id)}
                onCancelEdit={() => { setEditing(null); setEditField(''); }}
                onDelete={() => handleDelete(interaction.id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function InteractionCard({
  interaction, hcp, editing, editField, editValue,
  onEditValue, onStartEdit, onSaveEdit, onCancelEdit, onDelete
}) {
  const EDITABLE_FIELDS = [
    { key: 'sentiment', label: 'Sentiment' },
    { key: 'next_steps', label: 'Next Steps' },
    { key: 'summary', label: 'Summary' },
    { key: 'products_discussed', label: 'Products Discussed' },
    { key: 'status', label: 'Status' },
  ];

  return (
    <div className="card" style={{ padding: 'var(--space-lg)' }}>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-md)' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: 'var(--color-surface-2)',
            border: '1px solid var(--color-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 700, color: 'var(--color-text)', flexShrink: 0,
          }}>
            {hcp?.name?.split(' ').slice(-1)[0]?.[0] || '?'}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{hcp?.name || `HCP #${interaction.hcp_id}`}</div>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              {hcp?.specialty} · {interaction.interaction_type} · {interaction.duration_minutes}min
              {interaction.date ? ` · ${format(new Date(interaction.date), 'MMM d, yyyy')}` : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className={`badge badge-${interaction.sentiment || 'neutral'}`}>{interaction.sentiment || 'neutral'}</span>
          <span className={`badge badge-${interaction.status || 'logged'}`}>{interaction.status || 'logged'}</span>
          <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onDelete}>Delete</button>
        </div>
      </div>

      {/* Summary */}
      {interaction.summary && (
        <div style={{
          padding: '10px 14px',
          background: 'var(--color-surface-2)',
          borderLeft: '3px solid var(--color-accent)',
          borderRadius: '0 8px 8px 0',
          fontSize: 13, color: 'var(--color-text-muted)',
          marginBottom: 'var(--space-md)',
          lineHeight: 1.5,
        }}>
          {interaction.summary}
        </div>
      )}

      {/* Tags */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 'var(--space-md)' }}>
        {(interaction.products_discussed || []).map(p => (
          <span key={p} style={{
            padding: '3px 10px', borderRadius: 20,
            background: 'rgba(56,139,253,0.1)', color: 'var(--color-info)',
            fontSize: 12, fontWeight: 500,
          }}>{p}</span>
        ))}
        {(interaction.key_topics || []).map(t => (
          <span key={t} style={{
            padding: '3px 10px', borderRadius: 20,
            background: 'var(--color-surface-2)', color: 'var(--color-text-muted)',
            fontSize: 12, border: '1px solid var(--color-border)',
          }}>{t}</span>
        ))}
      </div>

      {/* Editable fields */}
      {editing ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--color-border-soft)' }}>
          <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Editing: {editField}
          </span>
          <input
            value={editValue}
            onChange={e => onEditValue(e.target.value)}
            style={{ flex: 1 }}
            autoFocus
            onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(); if (e.key === 'Escape') onCancelEdit(); }}
          />
          <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: 12 }} onClick={onSaveEdit}>Save</button>
          <button className="btn btn-ghost" style={{ padding: '6px 14px', fontSize: 12 }} onClick={onCancelEdit}>Cancel</button>
        </div>
      ) : (
        <div style={{ borderTop: '1px solid var(--color-border-soft)', paddingTop: 'var(--space-sm)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {EDITABLE_FIELDS.map(f => (
            <button
              key={f.key}
              className="btn btn-ghost"
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => onStartEdit(interaction, f.key)}
            >
              Edit {f.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
