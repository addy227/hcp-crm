import React from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card" style={{ flex: 1, minWidth: 160 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, color: accent || 'var(--color-text)', lineHeight: 1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 12, color: 'var(--color-text-subtle)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const interactions = useSelector(s => s.interactions.items);
  const hcps = useSelector(s => s.hcps.items);

  const positiveCount = interactions.filter(i => i.sentiment === 'positive').length;
  const highPotential = hcps.filter(h => h.prescribing_potential === 'high').length;
  const recentInteractions = interactions.slice(0, 5);

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 'var(--space-xl)' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
          {format(new Date(), 'EEEE, MMMM d, yyyy')} · Overview of your HCP territory
        </p>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 'var(--space-md)', marginBottom: 'var(--space-xl)', flexWrap: 'wrap' }}>
        <StatCard label="Total HCPs" value={hcps.length} sub="In your territory" />
        <StatCard label="Interactions" value={interactions.length} sub="All time" accent="var(--color-accent)" />
        <StatCard label="High Potential" value={highPotential} sub="HCPs" accent="var(--color-success)" />
        <StatCard label="Positive Sentiment" value={positiveCount} sub="Interactions" accent="var(--color-info)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-lg)' }}>
        {/* Recent Interactions */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 'var(--space-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Recent Interactions</span>
            <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => navigate('/interactions')}>View all</button>
          </div>
          {recentInteractions.length === 0 ? (
            <div style={{ color: 'var(--color-text-subtle)', textAlign: 'center', padding: '24px 0' }}>
              No interactions yet. <button className="btn btn-primary" style={{ marginLeft: 8 }} onClick={() => navigate('/log')}>Log one</button>
            </div>
          ) : (
            recentInteractions.map(interaction => (
              <div key={interaction.id} style={{
                display: 'flex', gap: 12, padding: '10px 0',
                borderBottom: '1px solid var(--color-border-soft)',
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: 'var(--color-accent-glow)',
                  border: '1px solid var(--color-accent)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 600, color: 'var(--color-accent)',
                  flexShrink: 0,
                }}>
                  {interaction.rep_name?.[0] || 'R'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    HCP #{interaction.hcp_id} · {interaction.interaction_type}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {interaction.summary || interaction.raw_notes || 'No summary'}
                  </div>
                </div>
                <span className={`badge badge-${interaction.sentiment || 'neutral'}`} style={{ flexShrink: 0, alignSelf: 'center' }}>
                  {interaction.sentiment || 'neutral'}
                </span>
              </div>
            ))
          )}
        </div>

        {/* HCP List */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 'var(--space-md)' }}>HCP Directory</div>
          {hcps.length === 0 ? (
            <div style={{ color: 'var(--color-text-subtle)', textAlign: 'center', padding: '24px 0' }}>No HCPs loaded.</div>
          ) : (
            hcps.map(hcp => (
              <div key={hcp.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 0', borderBottom: '1px solid var(--color-border-soft)',
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: 'var(--color-surface-2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, fontWeight: 600, color: 'var(--color-text)',
                  flexShrink: 0,
                }}>
                  {hcp.name.split(' ').slice(-1)[0]?.[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{hcp.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{hcp.specialty} · {hcp.institution}</div>
                </div>
                <span className={`badge badge-${hcp.prescribing_potential || 'neutral'}`}>
                  {hcp.prescribing_potential || '—'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
