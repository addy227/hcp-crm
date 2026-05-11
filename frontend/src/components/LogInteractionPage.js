import React from 'react';
import ChatLogger from './ChatLogger';

export default function LogInteractionPage() {
  return (
    <div style={{ height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: 16, flexShrink: 0 }}>
        <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>Log interaction</h1>
        <p style={{ color: '#6b7280', fontSize: 13 }}>
          Record an HCP interaction via structured form or conversational AI assistant
        </p>
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <ChatLogger />
      </div>
    </div>
  );
}