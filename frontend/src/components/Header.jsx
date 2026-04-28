import { Shield } from 'lucide-react';

export default function Header({ step, onReset }) {
  return (
    <header style={{
      background: 'rgba(5, 5, 5, 0.85)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderBottom: '1px solid rgba(236,72,153,0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '0 24px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div
          onClick={onReset}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #ec4899, #3b82f6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(236,72,153,0.3)',
          }}>
            <Shield size={20} color="white" />
          </div>
          <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white' }}>
            FairGuard<span style={{ color: '#f472b6' }}>AI</span>
          </span>
        </div>

        {step > 0 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {['Upload', 'Configure', 'Analyze'].map((label, i) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: step > i ? 'linear-gradient(135deg, #ec4899, #be185d)' : 'transparent',
                  border: step > i ? 'none' : '2px solid rgba(236,72,153,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: step > i ? 'white' : 'var(--text-secondary)',
                  transition: 'all 0.3s ease',
                  boxShadow: step > i ? '0 0 12px rgba(236,72,153,0.3)' : 'none',
                }}>
                  {step > i + 1 ? '✓' : i + 1}
                </div>
                <span style={{
                  fontSize: '0.8rem',
                  color: step > i ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: step === i + 1 ? 600 : 400,
                }}>
                  {label}
                </span>
                {i < 2 && (
                  <div style={{
                    width: 32,
                    height: 2,
                    background: step > i + 1
                      ? 'linear-gradient(90deg, #ec4899, #3b82f6)'
                      : 'rgba(236,72,153,0.1)',
                    borderRadius: 1,
                    transition: 'background 0.3s ease',
                  }} />
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{
            fontSize: '0.75rem',
            color: '#f472b6',
            padding: '4px 10px',
            background: 'rgba(236,72,153,0.08)',
            borderRadius: 8,
            border: '1px solid rgba(236,72,153,0.15)',
          }}>
            v2.0
          </span>
        </div>
      </div>
    </header>
  );
}
