import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { clearNotification } from '../store/uiSlice';
import { useEffect } from 'react';

const NAV = [
  { to: '/dashboard',    label: 'Dashboard',       icon: '⬡' },
  { to: '/log',          label: 'Log interaction',  icon: '✦' },
  { to: '/interactions', label: 'Interactions',     icon: '≡' },
];

export default function Layout({ children }) {
  const dispatch = useDispatch();
  const notification = useSelector(s => s.ui.notification);

  useEffect(() => {
    if (notification) {
      const t = setTimeout(() => dispatch(clearNotification()), 3500);
      return () => clearTimeout(t);
    }
  }, [notification, dispatch]);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#f3f4f6' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, minWidth: 220,
        background: '#fff',
        borderRight: '0.5px solid #e5e7eb',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Logo */}
        <div style={{ padding: '18px 20px 14px', borderBottom: '0.5px solid #f3f4f6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, background: '#2563eb',
              borderRadius: 8, display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 15, fontWeight: 600, color: '#fff',
            }}>H</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>HCP CRM</div>
              <div style={{ fontSize: 10, color: '#9ca3af', letterSpacing: 1 }}>LIFE SCIENCES</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '10px 8px' }}>
          <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 500, letterSpacing: 1, padding: '0 8px 8px', textTransform: 'uppercase' }}>
            Menu
          </div>
          {NAV.map(item => (
            <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 9,
              padding: '8px 10px', borderRadius: 8, marginBottom: 2,
              color: isActive ? '#2563eb' : '#6b7280',
              background: isActive ? '#eff6ff' : 'transparent',
              fontWeight: isActive ? 500 : 400,
              fontSize: 13, textDecoration: 'none',
              transition: 'all 0.15s ease',
              borderLeft: isActive ? '2px solid #2563eb' : '2px solid transparent',
            })}>
              <span style={{ fontSize: 14 }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid #f3f4f6', fontSize: 11, color: '#9ca3af' }}>
          <div style={{ fontWeight: 500, color: '#6b7280', marginBottom: 3 }}>AI assistant</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
            Online · llama-3.3-70b
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {notification && (
          <div style={{
            position: 'fixed', top: 20, right: 20, zIndex: 9999,
            background: notification.type === 'success' ? '#16a34a' : '#dc2626',
            color: '#fff', padding: '10px 18px', borderRadius: 8,
            fontSize: 13, fontWeight: 500,
          }}>
            {notification.message}
          </div>
        )}
        <div style={{ flex: 1, overflow: 'auto', padding: 28 }}>
          {children}
        </div>
      </main>
    </div>
  );
}
