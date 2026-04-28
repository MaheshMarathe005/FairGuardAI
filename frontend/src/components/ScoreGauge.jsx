const COLORS = {
  good: '#10b981',
  okay: '#f59e0b',
  bad: '#ef4444',
  ring: 'rgba(236,72,153,0.1)',
};

export default function ScoreGauge({ score, size = 180, label = 'Fairness Score' }) {
  const percentage = Math.round(score * 100);
  const color = percentage >= 80 ? COLORS.good : percentage >= 60 ? COLORS.okay : COLORS.bad;

  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score * circumference);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <defs>
            <linearGradient id={`gauge-grad-${label}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="50%" stopColor={color} />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.ring}
            strokeWidth={10}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={`url(#gauge-grad-${label})`}
            strokeWidth={10}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 1.5s ease-out',
              filter: `drop-shadow(0 0 10px ${color}50)`,
            }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
        }}>
          <div style={{
            fontSize: size * 0.22,
            fontWeight: 800,
            color,
            lineHeight: 1,
          }}>
            {percentage}
          </div>
          <div style={{
            fontSize: size * 0.07,
            color: 'var(--text-secondary)',
            marginTop: 4,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontWeight: 600,
          }}>
            / 100
          </div>
        </div>
      </div>
      <div style={{
        fontSize: '0.85rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
      }}>
        {label}
      </div>
      <div style={{
        padding: '4px 14px',
        borderRadius: 20,
        fontSize: '0.75rem',
        fontWeight: 600,
        background: `${color}15`,
        color,
        border: `1px solid ${color}35`,
      }}>
        {percentage >= 80 ? 'FAIR' : percentage >= 60 ? 'MODERATE BIAS' : 'SIGNIFICANT BIAS'}
      </div>
    </div>
  );
}
