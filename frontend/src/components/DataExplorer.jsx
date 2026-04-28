import { Table, Columns, Tag, ArrowRight, Settings, ChevronDown, Info } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function DataExplorer({ dataset, onRunAudit, loading }) {
  const [target, setTarget] = useState('');
  const [selectedAttrs, setSelectedAttrs] = useState([]);

  useEffect(() => {
    if (dataset?.suggested_target) setTarget(dataset.suggested_target);
    if (dataset?.protected_attributes) setSelectedAttrs([...dataset.protected_attributes]);
  }, [dataset]);

  const toggleAttr = (attr) => {
    setSelectedAttrs(prev =>
      prev.includes(attr) ? prev.filter(a => a !== attr) : [...prev, attr]
    );
  };

  const numericCols = dataset?.numeric_columns || [];
  const binaryCols = numericCols.filter(c => {
    const preview = dataset?.preview || [];
    const vals = new Set(preview.map(r => r[c]));
    return vals.size <= 3;
  });
  const targetOptions = binaryCols.length > 0 ? binaryCols : numericCols;

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px 80px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: 'rgba(236,72,153,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Settings size={20} color="#f472b6" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Configure Audit</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Select the target variable and protected attributes to analyze
          </p>
        </div>
      </div>

      {dataset?.description && (
        <div style={{
          padding: '12px 18px',
          background: 'rgba(236,72,153,0.04)',
          border: '1px solid rgba(236,72,153,0.1)',
          borderRadius: 12,
          marginBottom: 24,
          fontSize: '0.83rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.5,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
        }}>
          <Info size={16} color="#f472b6" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>{dataset.source && `${dataset.source}: `}</strong>
            {dataset.description}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Columns size={16} color="#f472b6" />
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Dataset Info</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{
              background: 'rgba(236,72,153,0.06)',
              borderRadius: 10,
              padding: 14,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f472b6' }}>
                {dataset?.rows || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Rows</div>
            </div>
            <div style={{
              background: 'rgba(236,72,153,0.06)',
              borderRadius: 10,
              padding: 14,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f472b6' }}>
                {dataset?.columns?.length || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Columns</div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              Columns
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(dataset?.columns || []).map(col => (
                <span key={col} style={{
                  padding: '4px 10px',
                  borderRadius: 8,
                  fontSize: '0.75rem',
                  background: (dataset?.protected_attributes || []).includes(col)
                    ? 'rgba(245,158,11,0.1)'
                    : 'rgba(255,255,255,0.03)',
                  border: '1px solid',
                  borderColor: (dataset?.protected_attributes || []).includes(col)
                    ? 'rgba(245,158,11,0.25)'
                    : 'rgba(255,255,255,0.06)',
                  color: (dataset?.protected_attributes || []).includes(col)
                    ? '#fbbf24'
                    : 'var(--text-secondary)',
                }}>
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Tag size={16} color="#f472b6" />
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Audit Configuration</span>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              Target Variable (outcome column)
            </label>
            <div style={{ position: 'relative' }}>
              <select
                value={target}
                onChange={e => setTarget(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(236,72,153,0.12)',
                  background: 'rgba(12,8,14,0.8)',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  appearance: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="">Select target column...</option>
                {targetOptions.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown size={16} style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
                pointerEvents: 'none',
              }} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              Protected Attributes
              <span style={{ color: '#fbbf24', marginLeft: 4 }}>(auto-detected)</span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(dataset?.protected_attributes || []).map(attr => (
                <label key={attr} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: selectedAttrs.includes(attr)
                    ? 'rgba(236,72,153,0.06)'
                    : 'transparent',
                  border: '1px solid',
                  borderColor: selectedAttrs.includes(attr)
                    ? 'rgba(236,72,153,0.15)'
                    : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}>
                  <input
                    type="checkbox"
                    checked={selectedAttrs.includes(attr)}
                    onChange={() => toggleAttr(attr)}
                    style={{ accentColor: '#ec4899' }}
                  />
                  <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{attr}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Table size={16} color="#f472b6" />
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Data Preview</span>
          <span style={{
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            marginLeft: 'auto',
          }}>
            Showing first 10 rows
          </span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.8rem',
          }}>
            <thead>
              <tr>
                {(dataset?.columns || []).map(col => (
                  <th key={col} style={{
                    padding: '10px 14px',
                    textAlign: 'left',
                    borderBottom: '2px solid rgba(236,72,153,0.1)',
                    color: (dataset?.protected_attributes || []).includes(col)
                      ? '#fbbf24'
                      : 'var(--text-secondary)',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    fontSize: '0.75rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}>
                    {col}
                    {(dataset?.protected_attributes || []).includes(col) && ' ⚡'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(dataset?.preview || []).map((row, i) => (
                <tr key={i} style={{
                  borderBottom: '1px solid rgba(255,255,255,0.03)',
                }}>
                  {(dataset?.columns || []).map(col => (
                    <td key={col} style={{
                      padding: '8px 14px',
                      whiteSpace: 'nowrap',
                      color: 'var(--text-secondary)',
                    }}>
                      {row[col]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button
          className="btn-primary"
          disabled={!target || loading}
          onClick={() => onRunAudit(target, selectedAttrs.length > 0 ? selectedAttrs : null)}
          style={{ padding: '14px 40px', fontSize: '1rem' }}
        >
          {loading ? (
            <>
              <div style={{
                width: 18,
                height: 18,
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: 'white',
                borderRadius: '50%',
                animation: 'spin-slow 0.8s linear infinite',
              }} />
              Analyzing...
            </>
          ) : (
            <>
              Run Bias Audit
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
