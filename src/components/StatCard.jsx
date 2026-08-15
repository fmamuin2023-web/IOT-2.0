import React from 'react';

export default function StatCard({ title, value, unit, icon, status, statusText }) {
  const getBadgeClass = (s) => {
    switch (s) {
      case 'normal': return 'success';
      case 'warning': return 'warning';
      case 'danger': return 'danger';
      case 'offline': return 'danger';
      default: return 'info';
    }
  };

  return (
    <div className="card">
      <div className="card-title text-muted">
        {icon}
        <span className="text-sm">{title}</span>
      </div>
      
      <div className="flex items-center justify-between" style={{ marginTop: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
          <span style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--color-text-main)' }}>
            {value}
          </span>
          <span className="text-muted font-semibold">{unit}</span>
        </div>
        
        {status && (
          <span className={`badge ${getBadgeClass(status)}`}>
            {statusText || status}
          </span>
        )}
      </div>
    </div>
  );
}
