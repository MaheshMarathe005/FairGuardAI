import { Shield, Upload, Database, ArrowRight, Sparkles, BarChart3, AlertTriangle, CheckCircle, Cpu, Scale, Eye, Wrench } from 'lucide-react';

export default function Landing({ onLoadSample, samples, onFileUpload, loading }) {
  const realDatasets = samples.filter(s => s.is_real);
  const syntheticDatasets = samples.filter(s => !s.is_real);

  return (
    <div className="animate-fade-in">
      <section style={{
        textAlign: 'center',
        padding: '72px 24px 48px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute',
          top: '45%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 700,
          height: 700,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, rgba(190,24,93,0.03) 40%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{
          display: 'inline-flex',
          padding: '6px 18px',
          borderRadius: 20,
          background: 'rgba(236,72,153,0.08)',
          border: '1px solid rgba(236,72,153,0.15)',
          marginBottom: 24,
          fontSize: '0.85rem',
          color: '#f472b6',
          fontWeight: 500,
          gap: 6,
          alignItems: 'center',
        }}>
          <Sparkles size={14} />
          AI-Powered Fairness Auditing Platform v2.0
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 5vw, 3.8rem)',
          fontWeight: 800,
          lineHeight: 1.1,
          marginBottom: 20,
          background: 'linear-gradient(135deg, #ffffff, #f472b6, #ec4899, #60a5fa, #3b82f6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundSize: '300% auto',
          animation: 'gradient-shift 6s ease infinite',
        }}>
          Detect Bias. Ensure Fairness.<br/>Protect People.
        </h1>

        <p style={{
          fontSize: '1.1rem',
          color: 'var(--text-secondary)',
          maxWidth: 680,
          margin: '0 auto 40px',
          lineHeight: 1.7,
        }}>
          Inspect datasets and ML models for hidden unfairness. Measure bias with 10+ metrics,
          detect proxy discrimination, train models with fairness constraints, and apply automated debiasing.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
          maxWidth: 1000,
          margin: '0 auto 56px',
        }}>
          {[
            { icon: BarChart3, title: '10+ Metrics', desc: 'Comprehensive fairness measurement', color: '#f472b6' },
            { icon: AlertTriangle, title: 'Auto Detection', desc: 'Finds protected attributes & proxies', color: '#60a5fa' },
            { icon: Cpu, title: 'Model Testing', desc: 'Train & evaluate ML models', color: '#f472b6' },
            { icon: Wrench, title: 'Debiasing', desc: 'Re-weighting & threshold optimization', color: '#60a5fa' },
            { icon: Eye, title: 'Proxy Detection', desc: 'Finds indirect discrimination', color: '#f472b6' },
            { icon: Scale, title: 'Legal Compliance', desc: 'Four-fifths rule & EEOC checks', color: '#60a5fa' },
          ].map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="card" style={{ textAlign: 'center', padding: 18 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: `${color}12`,
                border: `1px solid ${color}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px',
              }}>
                <Icon size={20} color={color} />
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 3 }}>{title}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '0 24px 80px' }}>
        <h2 style={{
          fontSize: '1.4rem',
          fontWeight: 700,
          marginBottom: 6,
          textAlign: 'center',
        }}>
          Get Started
        </h2>
        <p style={{
          textAlign: 'center',
          color: 'var(--text-secondary)',
          marginBottom: 28,
          fontSize: '0.9rem',
        }}>
          Upload your dataset or choose from real-world & synthetic samples
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 28 }}>
          <label
            className="card"
            style={{
              cursor: 'pointer',
              textAlign: 'center',
              padding: 36,
              border: '2px dashed rgba(236,72,153,0.15)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(236,72,153,0.15) 0%, rgba(190,24,93,0.08) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 30px rgba(236,72,153,0.1)',
            }}>
              <Upload size={24} color="#f472b6" />
            </div>
            <div style={{ fontWeight: 600, fontSize: '1rem' }}>Upload CSV Dataset</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Drag & drop or click to browse
            </div>
            <input type="file" accept=".csv" style={{ display: 'none' }} onChange={onFileUpload} />
          </label>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Database size={18} color="#f472b6" />
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Real-World Datasets</span>
              <span style={{
                padding: '2px 8px',
                borderRadius: 10,
                fontSize: '0.65rem',
                fontWeight: 600,
                background: 'rgba(16,185,129,0.12)',
                color: '#6ee7b7',
                border: '1px solid rgba(16,185,129,0.25)',
                marginLeft: 'auto',
              }}>DOCUMENTED BIAS</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {realDatasets.map(s => (
                <DatasetButton key={s.name} s={s} loading={loading} onClick={() => onLoadSample(s.name)} />
              ))}
            </div>
          </div>
        </div>

        {syntheticDatasets.length > 0 && (
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Database size={18} color="#f472b6" />
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Synthetic Datasets</span>
              <span style={{
                padding: '2px 8px',
                borderRadius: 10,
                fontSize: '0.65rem',
                fontWeight: 600,
                background: 'rgba(236,72,153,0.1)',
                color: '#f9a8d4',
                border: '1px solid rgba(236,72,153,0.2)',
                marginLeft: 'auto',
              }}>DEMO</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {syntheticDatasets.map(s => (
                <DatasetButton key={s.name} s={s} loading={loading} onClick={() => onLoadSample(s.name)} compact />
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: 20, marginTop: 16 }}>
            <div style={{
              width: 40, height: 40,
              border: '3px solid rgba(236,72,153,0.1)',
              borderTopColor: '#ec4899',
              borderRadius: '50%',
              animation: 'spin-slow 0.8s linear infinite',
              margin: '0 auto 12px',
            }} />
            <span style={{ color: 'var(--text-secondary)' }}>Loading dataset...</span>
          </div>
        )}
      </section>
    </div>
  );
}

function DatasetButton({ s, loading, onClick, compact }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      style={{
        background: 'rgba(236,72,153,0.03)',
        border: '1px solid rgba(236,72,153,0.08)',
        borderRadius: 12,
        padding: compact ? '10px 14px' : '12px 16px',
        cursor: loading ? 'not-allowed' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color: 'var(--text-primary)',
        transition: 'all 0.25s ease',
        textAlign: 'left',
        width: '100%',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = 'rgba(236,72,153,0.08)';
        e.currentTarget.style.borderColor = 'rgba(236,72,153,0.25)';
        e.currentTarget.style.boxShadow = '0 0 16px rgba(236,72,153,0.06)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = 'rgba(236,72,153,0.03)';
        e.currentTarget.style.borderColor = 'rgba(236,72,153,0.08)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div>
        <div style={{ fontWeight: 600, fontSize: compact ? '0.82rem' : '0.88rem' }}>{s.display_name}</div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>
          {s.rows.toLocaleString()} rows &middot; {s.columns.length} cols
          {s.source && <> &middot; {s.source}</>}
        </div>
        {s.description && !compact && (
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
            {s.description.substring(0, 120)}{s.description.length > 120 ? '...' : ''}
          </div>
        )}
      </div>
      <ArrowRight size={16} color="#f472b6" style={{ flexShrink: 0 }} />
    </button>
  );
}
