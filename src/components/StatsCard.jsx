import React from 'react';

export const StatsCard = ({ title, value, icon: Icon, color = '#6C5CE7', trend, onClick, onMouseEnter, onFocus, style = {}, className = '' }) => {
  const isClickable = typeof onClick === 'function';

  return (
    <div
      className={`stat-card ${isClickable ? 'clickable-stat-card' : ''} ${className}`}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
      style={{
        '--accent-color': color,
        cursor: isClickable ? 'pointer' : 'default',
        ...style,
      }}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={isClickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      title={isClickable ? `Click to view ${title}` : undefined}
    >
      {/* Top micro badge clip / lanyard slot accent */}
      <div className="stat-badge-clip" />

      {/* Background ambient accent glow */}
      <div
        className="stat-card-glow"
        style={{
          background: `radial-gradient(circle at 90% 10%, ${color}1a 0%, transparent 70%)`,
        }}
      />

      <div className="stat-info">
        <div className="stat-label">
          <span
            className="stat-pulse-dot"
            style={{ background: color, boxShadow: `0 0 8px ${color}88` }}
          />
          <span>{title}</span>
        </div>
        <div className="stat-value">{value}</div>
        {trend && (
          <div className="stat-trend-pill">
            <span className="trend-dot" />
            <span>{trend}</span>
            {isClickable && <span style={{ marginLeft: '2px', opacity: 0.8 }}>→</span>}
          </div>
        )}
      </div>

      <div
        className="stat-icon"
        style={{
          background: `radial-gradient(circle, ${color}28 0%, ${color}0d 100%)`,
          border: `1px solid ${color}44`,
          color: color,
          boxShadow: `0 6px 16px ${color}20`,
        }}
      >
        <Icon size={22} />
      </div>
    </div>
  );
};

export default StatsCard;
