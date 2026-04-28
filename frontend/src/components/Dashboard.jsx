import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, ScatterChart, Scatter, Cell,
} from 'recharts';
import {
  Shield, AlertTriangle, TrendingUp, Users, Target, Zap,
  ChevronDown, ChevronUp, FileText, Download, ArrowLeft, Info,
  CheckCircle, XCircle, AlertCircle, Activity, Link2, Cpu, Wrench,
  Heart, Upload, Shuffle, Layers, Eye, BarChart2, Sparkles, Key,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import ScoreGauge from './ScoreGauge';

const CHART_COLORS = ['#ec4899', '#60a5fa', '#f43f5e', '#10b981', '#f59e0b', '#3b82f6', '#f472b6', '#14b8a6'];
const API = '/api';

function MetricCard({ metric, index }) {
  const [expanded, setExpanded] = useState(false);
  const score = metric.score != null ? metric.score : null;
  const scoreColor = score >= 0.8 ? '#10b981' : score >= 0.6 ? '#f59e0b' : '#ef4444';

  return (
    <div
      className="card animate-fade-in"
      style={{ animationDelay: `${index * 80}ms`, borderLeftWidth: 3, borderLeftColor: metric.bias_detected ? '#ef4444' : '#10b981' }}
    >
      <div onClick={() => setExpanded(!expanded)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {metric.bias_detected ? <XCircle size={18} color="#ef4444" /> : <CheckCircle size={18} color="#10b981" />}
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{metric.metric}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2, maxWidth: 500 }}>
              {metric.description?.substring(0, 100)}{metric.description?.length > 100 ? '...' : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {score != null && <div style={{ fontSize: '1.2rem', fontWeight: 700, color: scoreColor }}>{(score * 100).toFixed(0)}%</div>}
          {metric.p_value != null && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>p-value</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: metric.p_value < 0.05 ? '#ef4444' : '#10b981' }}>{metric.p_value.toFixed(4)}</div>
            </div>
          )}
          {metric.value != null && !score && (
            <div style={{ fontSize: '1.2rem', fontWeight: 700, color: metric.bias_detected ? '#ef4444' : '#10b981' }}>{metric.value}</div>
          )}
          <span className={`badge badge-${metric.bias_detected ? 'high' : 'low'}`}>{metric.bias_detected ? 'BIAS' : 'FAIR'}</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>{metric.description}</p>

          {metric.rates && (
            <div style={{ height: 180 }}>
              <ResponsiveContainer>
                <BarChart data={Object.entries(metric.rates).map(([name, value]) => ({ name, value: +(value * 100).toFixed(1) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#9b8a96', fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8, fontSize: '0.8rem' }} formatter={(v) => [`${v}%`, 'Rate']} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {Object.entries(metric.rates).map(([, value], i) => (
                      <Cell key={i} fill={value >= 0.5 ? '#ec4899' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {metric.positive_predictive_values && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>Positive Predictive Values by Group</div>
              {Object.entries(metric.positive_predictive_values).map(([group, rate]) => (
                <GroupBar key={group} group={group} rate={rate} color="#60a5fa" />
              ))}
            </div>
          )}

          {metric.true_positive_rates && !metric.false_positive_rates && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>True Positive Rates</div>
              {Object.entries(metric.true_positive_rates).map(([group, rate]) => (
                <GroupBar key={group} group={group} rate={rate} color="#ec4899" />
              ))}
            </div>
          )}

          {metric.true_positive_rates && metric.false_positive_rates && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>True Positive Rates</div>
                {Object.entries(metric.true_positive_rates).map(([group, rate]) => (
                  <GroupBar key={group} group={group} rate={rate} color="#ec4899" />
                ))}
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>False Positive Rates</div>
                {Object.entries(metric.false_positive_rates).map(([group, rate]) => (
                  <GroupBar key={group} group={group} rate={rate} color="#f59e0b" />
                ))}
              </div>
            </div>
          )}

          {metric.group_ratios && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>FN/FP Ratio by Group</div>
              {Object.entries(metric.group_ratios).map(([group, data]) => (
                <div key={group} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: '0.8rem' }}>
                  <span style={{ minWidth: 80 }}>{group}</span>
                  <span>FN: {data.false_negatives}</span>
                  <span>FP: {data.false_positives}</span>
                  <span style={{ fontWeight: 600, color: '#f472b6' }}>Ratio: {data.ratio === Infinity ? '∞' : data.ratio}</span>
                </div>
              ))}
            </div>
          )}

          {metric.threshold != null && (
            <div style={{ marginTop: 10, padding: '8px 12px', background: 'rgba(236,72,153,0.06)', borderRadius: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <Info size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
              Threshold: {metric.threshold * 100}% — values below indicate potential bias
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function GroupBar({ group, rate, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
      <span style={{ fontSize: '0.78rem', minWidth: 80, color: 'var(--text-secondary)' }}>{group}</span>
      <div style={{ flex: 1, height: 7, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${rate * 100}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 1s ease' }} />
      </div>
      <span style={{ fontSize: '0.78rem', fontWeight: 600, minWidth: 36, textAlign: 'right' }}>{(rate * 100).toFixed(0)}%</span>
    </div>
  );
}

function RecommendationCard({ rec, index }) {
  const icons = { critical: <AlertTriangle size={18} color="#dc2626" />, high: <AlertCircle size={18} color="#ef4444" />, medium: <AlertCircle size={18} color="#f59e0b" />, low: <CheckCircle size={18} color="#10b981" /> };
  const borderColors = { critical: '#dc2626', high: '#ef4444', medium: '#f59e0b', low: '#10b981' };
  return (
    <div className="card animate-slide-in" style={{ animationDelay: `${index * 80}ms`, borderLeftWidth: 3, borderLeftColor: borderColors[rec.severity] }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ marginTop: 2 }}>{icons[rec.severity]}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className={`badge badge-${rec.severity}`}>{rec.severity}</span>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{rec.title}</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 8 }}>{rec.detail}</p>
          <div style={{ padding: '8px 12px', background: 'rgba(236,72,153,0.06)', borderRadius: 8, fontSize: '0.8rem', lineHeight: 1.5, borderLeft: '3px solid #ec4899' }}>
            <strong style={{ color: '#f472b6' }}>Action:</strong>{' '}
            <span style={{ color: 'var(--text-secondary)' }}>{rec.action}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CorrelationHeatmap({ data }) {
  if (!data || !data.matrix) return null;
  const cols = data.columns;
  const size = Math.min(36, Math.floor(600 / cols.length));

  const getColor = (v) => {
    if (v >= 0.7) return '#ef4444';
    if (v >= 0.4) return '#f59e0b';
    if (v >= 0.2) return '#ec4899';
    if (v >= -0.2) return '#1e293b';
    if (v >= -0.4) return '#ec4899';
    return '#06b6d4';
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'inline-block' }}>
        <div style={{ display: 'flex', marginLeft: 90 }}>
          {cols.map(c => (
            <div key={c} style={{ width: size, fontSize: '0.6rem', color: 'var(--text-secondary)', transform: 'rotate(-45deg)', transformOrigin: 'left bottom', whiteSpace: 'nowrap', marginBottom: 4 }}>{c}</div>
          ))}
        </div>
        {cols.map((row, i) => (
          <div key={row} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 88, fontSize: '0.68rem', color: 'var(--text-secondary)', textAlign: 'right', paddingRight: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row}</div>
            {cols.map((col, j) => {
              const cell = data.matrix.find(m => m.x === col && m.y === row);
              const v = cell?.value || 0;
              return (
                <div key={col} title={`${row} × ${col}: ${v}`} style={{
                  width: size, height: size,
                  background: getColor(v),
                  opacity: Math.max(0.2, Math.abs(v)),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.55rem', color: Math.abs(v) > 0.3 ? 'white' : 'transparent',
                  borderRadius: 2,
                  margin: 1,
                }}>
                  {Math.abs(v) > 0.3 ? v.toFixed(1) : ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function HealthPanel({ health }) {
  if (!health) return null;
  const scoreColor = health.health_score >= 80 ? '#10b981' : health.health_score >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <div className="animate-fade-in">
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 24, marginBottom: 24 }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <ScoreGauge score={health.health_score / 100} size={160} label="Data Health" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {[
            { label: 'Total Rows', value: health.total_rows?.toLocaleString(), color: '#f472b6' },
            { label: 'Columns', value: health.total_columns, color: '#f472b6' },
            { label: 'Missing Cells', value: health.missing_cells, color: health.missing_percentage > 5 ? '#ef4444' : '#10b981' },
            { label: 'Missing %', value: `${health.missing_percentage}%`, color: health.missing_percentage > 5 ? '#ef4444' : '#10b981' },
            { label: 'Duplicates', value: health.duplicate_rows, color: health.duplicate_rows > 0 ? '#f59e0b' : '#10b981' },
            { label: 'Balance', value: `${(health.target_balance * 100).toFixed(0)}%`, color: health.target_balance > 0.7 ? '#10b981' : '#f59e0b' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card" style={{ textAlign: 'center', padding: 14 }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {health.issues?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={16} color="#f59e0b" /> Data Quality Issues
          </h4>
          {health.issues.map((issue, i) => (
            <div key={i} style={{
              padding: '10px 14px', borderRadius: 10,
              background: issue.type === 'critical' ? 'rgba(239,68,68,0.08)' : issue.type === 'warning' ? 'rgba(245,158,11,0.08)' : 'rgba(236,72,153,0.06)',
              border: '1px solid',
              borderColor: issue.type === 'critical' ? 'rgba(239,68,68,0.2)' : issue.type === 'warning' ? 'rgba(245,158,11,0.2)' : 'rgba(236,72,153,0.15)',
              fontSize: '0.82rem', color: 'var(--text-secondary)',
            }}>
              <span style={{
                fontWeight: 600, textTransform: 'uppercase', fontSize: '0.65rem', marginRight: 8,
                color: issue.type === 'critical' ? '#ef4444' : issue.type === 'warning' ? '#f59e0b' : '#f472b6',
              }}>
                {issue.type}
              </span>
              {issue.message}
            </div>
          ))}
        </div>
      )}

      {health.group_sizes && Object.entries(health.group_sizes).map(([attr, groups]) => (
        <div key={attr} className="card" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 10 }}>Group Distribution: {attr}</div>
          <div style={{ height: 160 }}>
            <ResponsiveContainer>
              <BarChart data={Object.entries(groups).map(([name, count]) => ({ name, count }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 10 }} />
                <YAxis tick={{ fill: '#9b8a96', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} />
                <Bar dataKey="count" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
}

function ModelPanel({ datasetId, target, protectedAttrs }) {
  const [subTab, setSubTab] = useState('train');
  const [modelResult, setModelResult] = useState(null);
  const [inspectResult, setInspectResult] = useState(null);
  const [counterfactualResult, setCounterfactualResult] = useState(null);
  const [compareResult, setCompareResult] = useState(null);
  const [explainResult, setExplainResult] = useState(null);
  const [loading, setLoading] = useState('');
  const [uploadedModelId, setUploadedModelId] = useState(null);
  const [uploadMsg, setUploadMsg] = useState('');

  const subTabs = [
    { id: 'train', label: 'Train & Test', icon: Cpu },
    { id: 'inspect', label: 'Inspect Model', icon: Eye },
    { id: 'counterfactual', label: 'Counterfactual', icon: Shuffle },
    { id: 'compare', label: 'Compare Models', icon: BarChart2 },
    { id: 'explain', label: 'Explainability', icon: Layers },
  ];

  const makeParams = () => {
    const params = new URLSearchParams({ target });
    if (protectedAttrs) protectedAttrs.forEach(a => params.append('protected_attrs', a));
    return params;
  };

  const trainModel = async () => {
    setLoading('train');
    try {
      const res = await fetch(`${API}/train/${datasetId}?${makeParams()}`, { method: 'POST' });
      setModelResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const runInspect = async () => {
    setLoading('inspect');
    try {
      const params = makeParams();
      if (uploadedModelId) params.append('model_id', uploadedModelId);
      const res = await fetch(`${API}/model/inspect/${datasetId}?${params}`, { method: 'POST' });
      setInspectResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const runCounterfactual = async () => {
    setLoading('counterfactual');
    try {
      const res = await fetch(`${API}/model/counterfactual/${datasetId}?${makeParams()}`, { method: 'POST' });
      setCounterfactualResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const runCompare = async () => {
    setLoading('compare');
    try {
      const res = await fetch(`${API}/model/compare/${datasetId}?${makeParams()}`, { method: 'POST' });
      setCompareResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const runExplain = async () => {
    setLoading('explain');
    try {
      const res = await fetch(`${API}/model/explain/${datasetId}?${makeParams()}`, { method: 'POST' });
      setExplainResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const handleModelUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading('upload');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API}/model/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (res.ok) {
        setUploadedModelId(data.id);
        setUploadMsg(`${data.type} model loaded`);
      } else {
        setUploadMsg(`Error: ${data.detail}`);
      }
    } catch (e) { setUploadMsg('Upload failed'); }
    setLoading('');
  };

  const ActionBtn = ({ onClick, isLoading, label, loadingLabel, icon: Icon }) => (
    <button className="btn-primary" onClick={onClick} disabled={!!isLoading} style={{ padding: '12px 28px' }}>
      {isLoading ? (
        <>
          <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin-slow 0.8s linear infinite' }} />
          {loadingLabel}
        </>
      ) : (
        <>{Icon && <Icon size={16} />} {label}</>
      )}
    </button>
  );

  const sensColor = (s) => s === 'high' ? '#ef4444' : s === 'medium' ? '#f59e0b' : '#10b981';

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', gap: 3, marginBottom: 20, background: 'var(--bg-card)', padding: 3, borderRadius: 12, border: '1px solid var(--border)', overflowX: 'auto' }}>
        {subTabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setSubTab(id)} style={{
            flex: '1 0 auto', padding: '8px 12px', borderRadius: 9, border: 'none',
            background: subTab === id ? 'rgba(236,72,153,0.2)' : 'transparent',
            color: subTab === id ? '#f472b6' : 'var(--text-secondary)',
            fontWeight: subTab === id ? 600 : 400, fontSize: '0.78rem', cursor: 'pointer',
            transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, whiteSpace: 'nowrap',
          }}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 20, padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Upload size={16} color="#f472b6" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Custom Model</span>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>Upload .pkl/.joblib (optional — default: GradientBoosting)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {uploadMsg && <span style={{ fontSize: '0.75rem', color: uploadedModelId ? '#10b981' : '#ef4444' }}>{uploadMsg}</span>}
            <label style={{
              padding: '6px 14px', borderRadius: 8, border: '1px solid var(--border)',
              background: 'var(--bg-secondary)', color: 'var(--text-secondary)',
              fontSize: '0.78rem', cursor: 'pointer', fontWeight: 500,
            }}>
              {loading === 'upload' ? 'Uploading...' : uploadedModelId ? 'Change Model' : 'Upload Model'}
              <input type="file" accept=".pkl,.joblib,.pickle" onChange={handleModelUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>

      {subTab === 'train' && (
        <div className="animate-fade-in">
          {!modelResult ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Cpu size={48} color="#f472b6" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Train a Model & Test Fairness</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 500, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Train a Gradient Boosting model on your data and evaluate its fairness across protected groups.
              </p>
              <ActionBtn onClick={trainModel} isLoading={loading === 'train'} label="Train & Evaluate" loadingLabel="Training..." icon={Cpu} />
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
                {Object.entries(modelResult.overall_metrics || {}).map(([key, val]) => (
                  <div key={key} className="card" style={{ textAlign: 'center', padding: 14 }}>
                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: val >= 0.7 ? '#10b981' : '#f59e0b' }}>{(val * 100).toFixed(1)}%</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{key.replace('_', ' ')}</div>
                  </div>
                ))}
              </div>
              <div className="card" style={{ marginBottom: 20 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <TrendingUp size={16} color="#f472b6" /> Feature Importance
                </h4>
                <div style={{ height: 250 }}>
                  <ResponsiveContainer>
                    <BarChart data={Object.entries(modelResult.feature_importances || {}).slice(0, 10).map(([name, value]) => ({ name, value: +(value * 100).toFixed(1) }))} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis type="number" tick={{ fill: '#9b8a96', fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" tick={{ fill: '#9b8a96', fontSize: 11 }} width={110} />
                      <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                      <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              {Object.entries(modelResult.fairness_by_attribute || {}).map(([attr, fairness]) => (
                <div key={attr} className="card" style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 12 }}>
                    Fairness: <span style={{ color: '#f472b6' }}>{attr}</span>
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {Object.entries(fairness).map(([key, metric], i) => {
                      if (key === 'confusion_matrices') return null;
                      if (typeof metric !== 'object' || !metric.metric) return null;
                      return <MetricCard key={key} metric={metric} index={i} />;
                    })}
                  </div>
                  {fairness.confusion_matrices?.matrices && (
                    <div style={{ marginTop: 14 }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>Per-Group Confusion Matrices</div>
                      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, Object.keys(fairness.confusion_matrices.matrices).length)}, 1fr)`, gap: 10 }}>
                        {Object.entries(fairness.confusion_matrices.matrices).map(([group, cm]) => (
                          <div key={group} style={{ background: 'rgba(236,72,153,0.04)', borderRadius: 10, padding: 12 }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 8, textAlign: 'center' }}>{group}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: '0.7rem' }}>
                              <div style={{ background: 'rgba(16,185,129,0.15)', padding: 6, borderRadius: 6, textAlign: 'center' }}>TP: {cm.tp}</div>
                              <div style={{ background: 'rgba(239,68,68,0.15)', padding: 6, borderRadius: 6, textAlign: 'center' }}>FP: {cm.fp}</div>
                              <div style={{ background: 'rgba(245,158,11,0.15)', padding: 6, borderRadius: 6, textAlign: 'center' }}>FN: {cm.fn}</div>
                              <div style={{ background: 'rgba(16,185,129,0.1)', padding: 6, borderRadius: 6, textAlign: 'center' }}>TN: {cm.tn}</div>
                            </div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: 6, textAlign: 'center' }}>
                              Acc: {(cm.accuracy * 100).toFixed(0)}% | Prec: {(cm.precision * 100).toFixed(0)}% | Rec: {(cm.recall * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button className="btn-secondary" onClick={trainModel} disabled={loading === 'train'}>Re-train Model</button>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'inspect' && (
        <div className="animate-fade-in">
          {!inspectResult ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Eye size={48} color="#f472b6" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Inspect Model for Bias</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 550, margin: '0 auto 20px', lineHeight: 1.5 }}>
                {uploadedModelId
                  ? `Inspect your uploaded model for fairness violations across protected groups.`
                  : `Train a GradientBoosting model and deeply inspect its predictions, feature influence, and fairness metrics across all protected groups.`}
              </p>
              <ActionBtn onClick={runInspect} isLoading={loading === 'inspect'} label="Run Inspection" loadingLabel="Inspecting..." icon={Eye} />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 20, padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Eye size={18} color="#f472b6" />
                    <span style={{ fontWeight: 700, fontSize: '1rem' }}>Model Inspection Report</span>
                    <span className={`badge badge-${inspectResult.bias_detected ? 'high' : 'low'}`}>
                      {inspectResult.bias_detected ? 'BIAS DETECTED' : 'FAIR'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Model: {inspectResult.model_type || 'GradientBoosting'}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 10 }}>
                  {Object.entries(inspectResult.overall_metrics || {}).map(([key, val]) => (
                    <div key={key} style={{ textAlign: 'center', padding: 12, background: 'rgba(236,72,153,0.04)', borderRadius: 10 }}>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: val >= 0.7 ? '#10b981' : '#f59e0b' }}>{(val * 100).toFixed(1)}%</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>{key.replace(/_/g, ' ')}</div>
                    </div>
                  ))}
                  <div style={{ textAlign: 'center', padding: 12, background: inspectResult.overall_fairness_score >= 0.8 ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', borderRadius: 10 }}>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700, color: inspectResult.overall_fairness_score >= 0.8 ? '#10b981' : '#ef4444' }}>{(inspectResult.overall_fairness_score * 100).toFixed(0)}%</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Fairness</div>
                  </div>
                </div>
              </div>

              {inspectResult.protected_feature_influence != null && (
                <div className="card" style={{ marginBottom: 20, padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <AlertTriangle size={16} color={inspectResult.protected_feature_influence > 0.15 ? '#ef4444' : '#10b981'} />
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Protected Feature Influence</span>
                    <span style={{ fontSize: '0.8rem', color: inspectResult.protected_feature_influence > 0.15 ? '#ef4444' : '#10b981', fontWeight: 700, marginLeft: 'auto' }}>
                      {(inspectResult.protected_feature_influence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, inspectResult.protected_feature_influence * 100 * 3)}%`,
                      height: '100%', borderRadius: 4,
                      background: inspectResult.protected_feature_influence > 0.15 ? '#ef4444' : inspectResult.protected_feature_influence > 0.08 ? '#f59e0b' : '#10b981',
                    }} />
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    {inspectResult.protected_feature_influence > 0.15
                      ? 'High influence — protected features strongly affect predictions. Consider removing or debiasing.'
                      : inspectResult.protected_feature_influence > 0.08
                      ? 'Moderate influence — some protected feature dependency detected.'
                      : 'Low influence — model relies minimally on protected features.'}
                  </div>
                </div>
              )}

              {inspectResult.feature_importances && (
                <div className="card" style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <TrendingUp size={16} color="#f472b6" /> Feature Importances
                  </h4>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer>
                      <BarChart data={Object.entries(inspectResult.feature_importances).slice(0, 12).map(([name, value]) => ({
                        name, value: +(value * 100).toFixed(1),
                        isProtected: (protectedAttrs || []).includes(name),
                      }))} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis type="number" tick={{ fill: '#9b8a96', fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fill: '#9b8a96', fontSize: 10 }} width={110} />
                        <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                          {Object.entries(inspectResult.feature_importances).slice(0, 12).map(([name], i) => (
                            <Cell key={i} fill={(protectedAttrs || []).includes(name) ? '#ef4444' : '#ec4899'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ display: 'flex', gap: 14, justifyContent: 'center', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    <span><span style={{ color: '#ef4444' }}>&#9632;</span> Protected</span>
                    <span><span style={{ color: '#ec4899' }}>&#9632;</span> Non-protected</span>
                  </div>
                </div>
              )}

              {Object.entries(inspectResult.fairness_by_attribute || {}).map(([attr, fairness]) => (
                <div key={attr} className="card" style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 12 }}>
                    Fairness: <span style={{ color: '#f472b6' }}>{attr}</span>
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {Object.entries(fairness).map(([key, metric], i) => {
                      if (key === 'confusion_matrices' || key === 'rate_comparison' || key === 'group_counts') return null;
                      if (typeof metric !== 'object' || !metric.metric) return null;
                      return <MetricCard key={key} metric={metric} index={i} />;
                    })}
                  </div>
                </div>
              ))}

              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button className="btn-secondary" onClick={runInspect} disabled={loading === 'inspect'}>Re-inspect</button>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'counterfactual' && (
        <div className="animate-fade-in">
          {!counterfactualResult ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Shuffle size={48} color="#f472b6" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Counterfactual Fairness Analysis</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 550, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Test causal fairness by flipping protected attributes and measuring how predictions change. If flipping race or gender changes the outcome, the model is causally unfair.
              </p>
              <ActionBtn onClick={runCounterfactual} isLoading={loading === 'counterfactual'} label="Run Counterfactual Analysis" loadingLabel="Analyzing..." icon={Shuffle} />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 20, padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Shuffle size={18} color="#f472b6" />
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>Counterfactual Fairness</span>
                  <span className={`badge badge-${counterfactualResult.summary?.overall_causal_fairness ? 'low' : 'high'}`}>
                    {counterfactualResult.summary?.overall_causal_fairness ? 'CAUSALLY FAIR' : 'CAUSALLY UNFAIR'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div style={{ textAlign: 'center', padding: 14, background: 'rgba(236,72,153,0.04)', borderRadius: 10 }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f472b6' }}>{counterfactualResult.summary?.attributes_tested || 0}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Attributes Tested</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: 14, background: 'rgba(239,68,68,0.05)', borderRadius: 10 }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>{counterfactualResult.summary?.causally_unfair || 0}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Unfair Attributes</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: 14, background: counterfactualResult.summary?.overall_causal_fairness ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.05)', borderRadius: 10 }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: counterfactualResult.summary?.overall_causal_fairness ? '#10b981' : '#ef4444' }}>
                      {counterfactualResult.summary?.overall_causal_fairness ? 'PASS' : 'FAIL'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Overall Verdict</div>
                  </div>
                </div>
              </div>

              {Object.entries(counterfactualResult.counterfactuals || {}).map(([attr, data]) => (
                <div key={attr} className="card" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Target size={16} color="#f472b6" />
                      Attribute: <span style={{ color: '#f472b6' }}>{attr}</span>
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '0.73rem', color: sensColor(data.sensitivity), fontWeight: 600, textTransform: 'uppercase' }}>
                        {data.sensitivity} sensitivity
                      </span>
                      <span className={`badge badge-${data.is_causally_fair ? 'low' : 'high'}`}>
                        {data.is_causally_fair ? 'FAIR' : 'UNFAIR'}
                      </span>
                    </div>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>
                      Prediction Flip Rate by Group Value
                    </div>
                    <div style={{ height: 180 }}>
                      <ResponsiveContainer>
                        <BarChart data={(data.flips || []).map(f => ({
                          name: f.set_to, flipRate: +(f.flip_rate * 100).toFixed(1),
                          probChange: +(f.avg_probability_change * 100).toFixed(1),
                          changed: f.predictions_changed,
                        }))}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 11 }} />
                          <YAxis tick={{ fill: '#9b8a96', fontSize: 11 }} />
                          <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8, fontSize: '0.8rem' }}
                            formatter={(v, name) => [`${v}%`, name === 'flipRate' ? 'Flip Rate' : 'Prob Change']} />
                          <Bar dataKey="flipRate" name="Flip Rate" fill="#ef4444" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="probChange" name="Avg Prob Change" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          <Legend wrapperStyle={{ fontSize: '0.7rem' }} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                    {(data.flips || []).map((f, i) => (
                      <div key={i} style={{
                        padding: '10px 14px', borderRadius: 10,
                        background: f.flip_rate > 0.05 ? 'rgba(239,68,68,0.06)' : 'rgba(16,185,129,0.04)',
                        border: '1px solid',
                        borderColor: f.flip_rate > 0.05 ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
                      }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 4 }}>Set to: {f.set_to}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {f.predictions_changed} predictions changed ({(f.flip_rate * 100).toFixed(1)}%)
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          Avg probability shift: {(f.avg_probability_change * 100).toFixed(1)}%
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, fontSize: '0.78rem', lineHeight: 1.5,
                    background: data.is_causally_fair ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
                    color: 'var(--text-secondary)',
                  }}>
                    <Info size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                    {data.is_causally_fair
                      ? `Changing "${attr}" has minimal effect on predictions (max flip rate: ${(data.max_flip_rate * 100).toFixed(1)}% < 5%). The model is causally fair w.r.t. this attribute.`
                      : `Changing "${attr}" significantly alters ${(data.max_flip_rate * 100).toFixed(1)}% of predictions. This indicates the model's decisions depend on this protected attribute.`}
                  </div>
                </div>
              ))}

              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button className="btn-secondary" onClick={runCounterfactual} disabled={loading === 'counterfactual'}>Re-run Analysis</button>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'compare' && (
        <div className="animate-fade-in">
          {!compareResult ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <BarChart2 size={48} color="#f472b6" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Model Comparison: Fairness vs Accuracy</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 550, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Compare two models side-by-side: one trained WITH protected features, one WITHOUT. See the accuracy-fairness tradeoff.
              </p>
              <ActionBtn onClick={runCompare} isLoading={loading === 'compare'} label="Compare Models" loadingLabel="Training..." icon={BarChart2} />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 20, padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <BarChart2 size={18} color="#f472b6" />
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>Accuracy vs Fairness Tradeoff</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                  {[
                    { label: 'Accuracy Drop', value: compareResult.comparison?.accuracy_drop, suffix: '%', negative: true },
                    { label: 'Fairness Improvement', value: compareResult.comparison?.fairness_improvement, suffix: '%' },
                    { label: 'Recommendation', value: null, text: compareResult.comparison?.fairness_improvement > 0 ? 'Remove protected features' : 'Keep all features' },
                  ].map((item, i) => (
                    <div key={i} style={{ textAlign: 'center', padding: 16, background: 'rgba(236,72,153,0.04)', borderRadius: 10 }}>
                      {item.value != null ? (
                        <div style={{ fontSize: '1.5rem', fontWeight: 700, color: item.negative ? (item.value > 0.05 ? '#f59e0b' : '#10b981') : (item.value > 0 ? '#10b981' : '#ef4444') }}>
                          {item.negative ? '-' : '+'}{(Math.abs(item.value) * 100).toFixed(1)}{item.suffix}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f472b6' }}>{item.text}</div>
                      )}
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 4 }}>{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                {['model_with_protected', 'model_without_protected'].map(key => {
                  const model = compareResult[key];
                  if (!model) return null;
                  const isWithProtected = key === 'model_with_protected';
                  return (
                    <div key={key} className="card" style={{ borderTop: `3px solid ${isWithProtected ? '#f59e0b' : '#10b981'}` }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isWithProtected ? <AlertTriangle size={14} color="#f59e0b" /> : <CheckCircle size={14} color="#10b981" />}
                        {model.name}
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 400, marginLeft: 'auto' }}>
                          {model.feature_count} features
                        </span>
                      </h4>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 14 }}>
                        {Object.entries(model.metrics || {}).map(([k, v]) => (
                          <div key={k} style={{ textAlign: 'center', padding: 10, background: 'rgba(236,72,153,0.03)', borderRadius: 8 }}>
                            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: v >= 0.7 ? '#10b981' : '#f59e0b' }}>{(v * 100).toFixed(1)}%</div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{k.replace(/_/g, ' ')}</div>
                          </div>
                        ))}
                      </div>
                      {Object.entries(model.fairness || {}).map(([attr, metrics]) => (
                        <div key={attr} style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6, color: '#f472b6' }}>{attr}</div>
                          {Object.entries(metrics).map(([mKey, m]) => {
                            if (typeof m !== 'object' || m.score == null) return null;
                            const sc = m.score;
                            return (
                              <div key={mKey} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', minWidth: 100 }}>{m.metric || mKey}</span>
                                <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{ width: `${sc * 100}%`, height: '100%', borderRadius: 3, background: sc >= 0.8 ? '#10b981' : sc >= 0.6 ? '#f59e0b' : '#ef4444' }} />
                                </div>
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, minWidth: 32, textAlign: 'right', color: sc >= 0.8 ? '#10b981' : sc >= 0.6 ? '#f59e0b' : '#ef4444' }}>
                                  {(sc * 100).toFixed(0)}%
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              <div className="card" style={{ marginBottom: 16 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 14 }}>Side-by-Side Comparison</h4>
                <div style={{ height: 220 }}>
                  <ResponsiveContainer>
                    <BarChart data={(() => {
                      const mWith = compareResult.model_with_protected?.metrics || {};
                      const mWithout = compareResult.model_without_protected?.metrics || {};
                      return Object.keys(mWith).map(k => ({
                        name: k.replace(/_/g, ' '),
                        'With Protected': +((mWith[k] || 0) * 100).toFixed(1),
                        'Without Protected': +((mWithout[k] || 0) * 100).toFixed(1),
                      }));
                    })()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#9b8a96', fontSize: 10 }} domain={[0, 100]} />
                      <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                      <Bar dataKey="With Protected" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Without Protected" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Legend wrapperStyle={{ fontSize: '0.7rem' }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button className="btn-secondary" onClick={runCompare} disabled={loading === 'compare'}>Re-compare</button>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'explain' && (
        <div className="animate-fade-in">
          {!explainResult ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Layers size={48} color="#f472b6" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Per-Group Explainability</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 550, margin: '0 auto 20px', lineHeight: 1.5 }}>
                Understand WHY the model behaves differently for different demographic groups. See which features drive predictions for each group and how importance varies.
              </p>
              <ActionBtn onClick={runExplain} isLoading={loading === 'explain'} label="Run Explainability" loadingLabel="Analyzing..." icon={Layers} />
            </div>
          ) : (
            <>
              {explainResult.overall_importances && (
                <div className="card" style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Layers size={16} color="#f472b6" /> Overall Feature Importances
                  </h4>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer>
                      <BarChart data={Object.entries(explainResult.overall_importances).slice(0, 10).map(([name, value]) => ({ name, value: +(value * 100).toFixed(1) }))} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis type="number" tick={{ fill: '#9b8a96', fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fill: '#9b8a96', fontSize: 10 }} width={110} />
                        <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                        <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {Object.entries(explainResult.group_analysis || {}).map(([attr, analysis]) => (
                <div key={attr} style={{ marginBottom: 24 }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
                    <Users size={16} color="#f472b6" />
                    Group Analysis: <span style={{ color: '#f472b6' }}>{attr}</span>
                  </h4>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, marginBottom: 16 }}>
                    {Object.entries(analysis.groups || {}).map(([group, data]) => (
                      <div key={group} className="card" style={{ padding: 14 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
                          <span>{group}</span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>n={data.sample_size}</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
                          <div style={{ textAlign: 'center', padding: 8, background: 'rgba(236,72,153,0.04)', borderRadius: 8 }}>
                            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#f472b6' }}>{(data.actual_positive_rate * 100).toFixed(0)}%</div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>Actual Rate</div>
                          </div>
                          <div style={{ textAlign: 'center', padding: 8, background: 'rgba(236,72,153,0.04)', borderRadius: 8 }}>
                            <div style={{ fontSize: '1rem', fontWeight: 700, color: data.predicted_positive_rate > data.actual_positive_rate + 0.1 ? '#ef4444' : data.predicted_positive_rate < data.actual_positive_rate - 0.1 ? '#f59e0b' : '#10b981' }}>
                              {(data.predicted_positive_rate * 100).toFixed(0)}%
                            </div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>Predicted Rate</div>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Top Features</div>
                        {Object.entries(data.top_features || {}).slice(0, 3).map(([feat, imp]) => (
                          <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{feat}</span>
                            <div style={{ width: 60, height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${imp * 100 * 3}%`, height: '100%', background: '#ec4899', borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: '0.65rem', fontWeight: 600, minWidth: 28, textAlign: 'right' }}>{(imp * 100).toFixed(0)}%</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {analysis.importance_variation && Object.keys(analysis.importance_variation).length > 0 && (
                    <div className="card" style={{ marginBottom: 16 }}>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 12 }}>Feature Importance Variation Across Groups</h4>
                      <div style={{ height: 220 }}>
                        <ResponsiveContainer>
                          <BarChart data={Object.entries(analysis.importance_variation).map(([feat, groups]) => {
                            const entry = { name: feat.length > 12 ? feat.slice(0, 10) + '..' : feat };
                            for (const [g, v] of Object.entries(groups)) entry[g] = +(v * 100).toFixed(1);
                            return entry;
                          })}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                            <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#9b8a96', fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8, fontSize: '0.75rem' }} formatter={(v) => [`${v}%`]} />
                            {Object.keys(Object.values(analysis.importance_variation)[0] || {}).map((g, i) => (
                              <Bar key={g} dataKey={g} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={[3, 3, 0, 0]} />
                            ))}
                            <Legend wrapperStyle={{ fontSize: '0.7rem' }} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button className="btn-secondary" onClick={runExplain} disabled={loading === 'explain'}>Re-analyze</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function DebiasingPanel({ datasetId, target, protectedAttrs, results }) {
  const [reweightResult, setReweightResult] = useState(null);
  const [thresholdResult, setThresholdResult] = useState(null);
  const [selectedAttr, setSelectedAttr] = useState(protectedAttrs?.[0] || '');
  const [loading, setLoading] = useState('');

  const runReweight = async () => {
    setLoading('reweight');
    try {
      const res = await fetch(`${API}/debias/reweight/${datasetId}?target=${target}&attribute=${selectedAttr}`, { method: 'POST' });
      setReweightResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  const runThreshold = async () => {
    setLoading('threshold');
    try {
      const params = new URLSearchParams({ target, attribute: selectedAttr });
      protectedAttrs?.forEach(a => params.append('protected_attrs', a));
      const res = await fetch(`${API}/debias/threshold/${datasetId}?${params}`, { method: 'POST' });
      setThresholdResult(await res.json());
    } catch (e) { console.error(e); }
    setLoading('');
  };

  return (
    <div className="animate-fade-in">
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <Wrench size={18} color="#f472b6" />
          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Select Protected Attribute</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(protectedAttrs || []).map(attr => (
            <button key={attr} onClick={() => setSelectedAttr(attr)} style={{
              padding: '8px 16px', borderRadius: 10, border: '1px solid',
              borderColor: selectedAttr === attr ? '#ec4899' : 'var(--border)',
              background: selectedAttr === attr ? 'rgba(236,72,153,0.15)' : 'transparent',
              color: selectedAttr === attr ? '#f472b6' : 'var(--text-secondary)',
              cursor: 'pointer', fontWeight: 500, fontSize: '0.85rem',
            }}>
              {attr}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 6 }}>Re-weighting</h4>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
            Assigns sample weights to balance outcome rates across groups without modifying data. A pre-processing technique.
          </p>
          <button className="btn-primary" onClick={runReweight} disabled={loading === 'reweight'} style={{ width: '100%', justifyContent: 'center' }}>
            {loading === 'reweight' ? 'Running...' : 'Apply Re-weighting'}
          </button>
        </div>

        <div className="card">
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 6 }}>Threshold Optimization</h4>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
            Finds the optimal decision threshold that maximizes both accuracy and fairness. A post-processing technique.
          </p>
          <button className="btn-primary" onClick={runThreshold} disabled={loading === 'threshold'} style={{ width: '100%', justifyContent: 'center' }}>
            {loading === 'threshold' ? 'Running...' : 'Optimize Threshold'}
          </button>
        </div>
      </div>

      {reweightResult && (
        <div className="card animate-fade-in" style={{ marginBottom: 20 }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle size={16} color="#10b981" /> Re-weighting Results
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Before (Original Rates)</div>
              {Object.entries(reweightResult.original_rates || {}).map(([group, rate]) => (
                <GroupBar key={group} group={group} rate={rate} color="#ef4444" />
              ))}
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>After (Re-weighted Rates)</div>
              {Object.entries(reweightResult.reweighted_rates || {}).map(([group, rate]) => (
                <GroupBar key={group} group={group} rate={rate} color="#10b981" />
              ))}
            </div>
          </div>
          <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(16,185,129,0.06)', borderRadius: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Weight range: [{reweightResult.weights_summary?.min} - {reweightResult.weights_summary?.max}], Mean: {reweightResult.weights_summary?.mean}
          </div>
        </div>
      )}

      {thresholdResult && (
        <div className="card animate-fade-in">
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle size={16} color="#10b981" /> Threshold Optimization Results
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div className="card" style={{ textAlign: 'center', padding: 14, background: 'rgba(239,68,68,0.05)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Default Threshold (0.5)</div>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                <span style={{ color: '#f472b6' }}>Acc: {(thresholdResult.improvement?.accuracy_at_default * 100).toFixed(1)}%</span>
                {' | '}
                <span style={{ color: thresholdResult.improvement?.fairness_at_default >= 0.8 ? '#10b981' : '#ef4444' }}>Fair: {(thresholdResult.improvement?.fairness_at_default * 100).toFixed(1)}%</span>
              </div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 14, background: 'rgba(16,185,129,0.05)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Optimal Threshold ({thresholdResult.optimal_threshold})</div>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                <span style={{ color: '#f472b6' }}>Acc: {(thresholdResult.improvement?.accuracy_at_optimal * 100).toFixed(1)}%</span>
                {' | '}
                <span style={{ color: thresholdResult.improvement?.fairness_at_optimal >= 0.8 ? '#10b981' : '#f59e0b' }}>Fair: {(thresholdResult.improvement?.fairness_at_optimal * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={thresholdResult.threshold_analysis || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="threshold" tick={{ fill: '#9b8a96', fontSize: 11 }} label={{ value: 'Threshold', position: 'bottom', fill: '#9b8a96', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9b8a96', fontSize: 11 }} domain={[0, 1]} />
                <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${(v * 100).toFixed(1)}%`]} />
                <Line type="monotone" dataKey="accuracy" stroke="#ec4899" strokeWidth={2} name="Accuracy" dot={false} />
                <Line type="monotone" dataKey="demographic_parity" stroke="#10b981" strokeWidth={2} name="Fairness (DP)" dot={false} />
                <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}


export default function Dashboard({ results, onBack, datasetId, target, protectedAttrs }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [aiInsights, setAiInsights] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');

  const handleKeyChange = (e) => {
    const val = e.target.value;
    setApiKey(val);
    localStorage.setItem('gemini_api_key', val);
  };

  const generateAiInsights = async () => {
    if (!apiKey) {
      setAiError("Please enter your Gemini API Key first.");
      return;
    }

    setLoadingAi(true);
    setAiError(null);
    try {
      const payload = { ...results, gemini_api_key: apiKey };
      const res = await fetch(`${API}/gemini-insights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAiInsights(data.insights);
    } catch (e) {
      setAiError(e.message);
    }
    setLoadingAi(false);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Shield },
    { id: 'health', label: 'Data Health', icon: Heart },
    { id: 'metrics', label: 'Metrics', icon: TrendingUp },
    { id: 'model', label: 'Model Inspection', icon: Cpu },
    { id: 'debias', label: 'Debiasing', icon: Wrench },
    { id: 'recommendations', label: 'Actions', icon: Zap },
    { id: 'report', label: 'Report', icon: FileText },
  ];

  const allMetrics = [];
  if (results.attribute_analysis) {
    for (const [attr, analysis] of Object.entries(results.attribute_analysis)) {
      for (const [key, metric] of Object.entries(analysis)) {
        if (typeof metric === 'object' && metric.metric) allMetrics.push({ ...metric, attribute: attr, key });
      }
    }
  }

  const biasCount = allMetrics.filter(m => m.bias_detected).length;
  const fairCount = allMetrics.filter(m => !m.bias_detected).length;

  const radarData = [];
  if (results.attribute_analysis) {
    for (const [attr, analysis] of Object.entries(results.attribute_analysis)) {
      const entry = { attribute: attr };
      ['demographic_parity', 'disparate_impact', 'equalized_odds', 'equal_opportunity', 'predictive_parity'].forEach(key => {
        if (analysis[key]?.score != null) entry[key] = +(analysis[key].score * 100).toFixed(0);
      });
      radarData.push(entry);
    }
  }

  const importanceData = results.feature_importance?.all_importances
    ? Object.entries(results.feature_importance.all_importances).slice(0, 10).map(([name, value]) => ({
        name, value: +(value * 100).toFixed(1),
        isProtected: (results.feature_importance.protected_importances || {})[name] != null,
      }))
    : [];

  const intersectionalData = results.intersectional_analysis?.group_details
    ? results.intersectional_analysis.group_details.filter(g => g.count >= 5).slice(0, 20).map(g => ({
        name: g.group.length > 20 ? g.group.substring(0, 18) + '...' : g.group,
        fullName: g.group, rate: +(g.rate * 100).toFixed(1), count: g.count,
      }))
    : [];

  const proxyData = results.proxy_detection?.proxies || [];

  const downloadReport = () => {
    const report = generateTextReport(results);
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fairguard_audit_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px 80px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={onBack} className="btn-secondary" style={{ padding: '8px 14px' }}><ArrowLeft size={16} /></button>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Bias Audit Results</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              {results.dataset_info?.rows?.toLocaleString()} rows &middot; {(results.dataset_info?.protected_attributes || []).length} protected attributes &middot; Target: {results.dataset_info?.target}
            </p>
          </div>
        </div>
        <button className="btn-primary" onClick={downloadReport}><Download size={16} /> Export Report</button>
      </div>

      <div style={{ display: 'flex', gap: 3, marginBottom: 28, background: 'var(--bg-card)', padding: 3, borderRadius: 14, border: '1px solid var(--border)', overflowX: 'auto' }}>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)} style={{
            flex: '1 0 auto', padding: '9px 14px', borderRadius: 11, border: 'none',
            background: activeTab === id ? 'linear-gradient(135deg, #ec4899, #3b82f6)' : 'transparent',
            color: activeTab === id ? 'white' : 'var(--text-secondary)',
            fontWeight: activeTab === id ? 600 : 400, fontSize: '0.8rem', cursor: 'pointer',
            transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap',
          }}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="animate-fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 28, marginBottom: 28 }}>
            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
              <ScoreGauge score={results.overall_fairness_score || 0} size={190} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {[
                { label: 'Total Metrics', value: allMetrics.length, color: '#f472b6', icon: Target },
                { label: 'Bias Detected', value: biasCount, color: '#ef4444', icon: AlertTriangle },
                { label: 'Fair Metrics', value: fairCount, color: '#10b981', icon: CheckCircle },
                { label: 'Proxy Features', value: proxyData.length, color: '#f59e0b', icon: Link2 },
              ].map(({ label, value, color, icon: Icon }) => (
                <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} color={color} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color }}>{value}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {radarData.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
              <div className="card">
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={16} color="#f472b6" /> Fairness by Attribute
                </h3>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={radarData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: '#9b8a96', fontSize: 10 }} />
                      <YAxis dataKey="attribute" type="category" tick={{ fill: '#9b8a96', fontSize: 11 }} width={70} />
                      <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                      <Bar dataKey="demographic_parity" name="Dem. Parity" fill="#ec4899" radius={[0, 3, 3, 0]} />
                      <Bar dataKey="disparate_impact" name="Disp. Impact" fill="#60a5fa" radius={[0, 3, 3, 0]} />
                      <Bar dataKey="equalized_odds" name="Eq. Odds" fill="#06b6d4" radius={[0, 3, 3, 0]} />
                      <Bar dataKey="equal_opportunity" name="Eq. Oppty" fill="#10b981" radius={[0, 3, 3, 0]} />
                      <Legend wrapperStyle={{ fontSize: '0.7rem', paddingTop: 6 }} iconSize={8} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card">
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={16} color="#f472b6" /> Feature Importance
                </h3>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={importanceData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis type="number" tick={{ fill: '#9b8a96', fontSize: 10 }} />
                      <YAxis dataKey="name" type="category" tick={{ fill: '#9b8a96', fontSize: 10 }} width={100} />
                      <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {importanceData.map((entry, i) => <Cell key={i} fill={entry.isProtected ? '#ef4444' : '#ec4899'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', gap: 14, justifyContent: 'center', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                  <span><span style={{ color: '#ef4444' }}>&#9632;</span> Protected</span>
                  <span><span style={{ color: '#ec4899' }}>&#9632;</span> Non-protected</span>
                </div>
              </div>
            </div>
          )}

          {proxyData.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Link2 size={16} color="#f59e0b" /> Proxy Bias Detection
                <span className="badge badge-medium">{proxyData.length} proxies found</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {proxyData.map((p, i) => (
                  <div key={i} style={{
                    padding: '10px 14px', borderRadius: 10,
                    background: p.risk === 'high' ? 'rgba(239,68,68,0.06)' : 'rgba(245,158,11,0.06)',
                    border: '1px solid',
                    borderColor: p.risk === 'high' ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.feature}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}> correlates with </span>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#f59e0b' }}>{p.protected_attribute}</span>
                      </div>
                      <span className={`badge badge-${p.risk === 'high' ? 'high' : 'medium'}`}>{(p.correlation * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.correlation_matrix && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={16} color="#f472b6" /> Correlation Heatmap
              </h3>
              <CorrelationHeatmap data={results.correlation_matrix} />
            </div>
          )}

          {intersectionalData.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={16} color="#f472b6" /> Intersectional Analysis
                {results.intersectional_analysis?.bias_detected && <span className="badge badge-high">BIAS DETECTED</span>}
              </h3>
              <div style={{ height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={intersectionalData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" tick={{ fill: '#9b8a96', fontSize: 9 }} angle={-35} textAnchor="end" height={70} />
                    <YAxis tick={{ fill: '#9b8a96', fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#150a12', border: '1px solid #2d1525', borderRadius: 8 }} formatter={(v, _, props) => [`${v}% (n=${props.payload.count})`, props.payload.fullName]} />
                    <Bar dataKey="rate" name="Rate" radius={[4, 4, 0, 0]}>
                      {intersectionalData.map((entry, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {(results.recommendations || []).length > 0 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={16} color="#f472b6" /> Top Recommendations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(results.recommendations || []).slice(0, 3).map((rec, i) => <RecommendationCard key={i} rec={rec} index={i} />)}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'health' && <HealthPanel health={results.dataset_health} />}

      {activeTab === 'metrics' && (
        <div className="animate-fade-in">
          {Object.entries(results.attribute_analysis || {}).map(([attr, analysis]) => (
            <div key={attr} style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <Target size={16} color="#f472b6" />
                Attribute: <span style={{ color: '#f472b6' }}>{attr}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 400, marginLeft: 'auto' }}>
                  {Object.keys(analysis.group_counts || {}).length} groups &middot; {Object.values(analysis.group_counts || {}).reduce((a, b) => a + b, 0)} samples
                </span>
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.entries(analysis).map(([key, metric], i) => {
                  if (typeof metric !== 'object' || !metric.metric) return null;
                  return <MetricCard key={key} metric={metric} index={i} />;
                })}
              </div>
            </div>
          ))}

          {results.theil_index && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12, borderBottom: '1px solid var(--border)', padding: '6px 0' }}>
                Global Inequality
              </h3>
              <MetricCard metric={results.theil_index} index={0} />
            </div>
          )}

          {results.feature_importance && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12, borderBottom: '1px solid var(--border)', padding: '6px 0' }}>Model Analysis</h3>
              <MetricCard metric={results.feature_importance} index={0} />
              {results.proxy_detection && <MetricCard metric={results.proxy_detection} index={1} />}
            </div>
          )}
        </div>
      )}

      {activeTab === 'model' && (
        <ModelPanel datasetId={datasetId} target={target} protectedAttrs={protectedAttrs} />
      )}

      {activeTab === 'debias' && (
        <DebiasingPanel datasetId={datasetId} target={target} protectedAttrs={protectedAttrs} results={results} />
      )}

      {activeTab === 'recommendations' && (
        <div className="animate-fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
            {['critical', 'high', 'medium', 'low'].map(sev => {
              const count = (results.recommendations || []).filter(r => r.severity === sev).length;
              const colors = { critical: '#dc2626', high: '#ef4444', medium: '#f59e0b', low: '#10b981' };
              return (
                <div key={sev} className="card" style={{ textAlign: 'center', padding: 14 }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: colors[sev] }}>{count}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{sev}</div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(results.recommendations || []).map((rec, i) => <RecommendationCard key={i} rec={rec} index={i} />)}
          </div>
        </div>
      )}

      {activeTab === 'report' && (
        <div className="animate-fade-in">
          <div className="card" style={{ padding: 28, marginBottom: 24, border: '1px solid rgba(236,72,153,0.3)', boxShadow: '0 0 30px rgba(236,72,153,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: aiInsights || loadingAi || aiError ? 20 : 0, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10, color: '#f5eef2' }}>
                  <Sparkles size={22} color="#ec4899" /> Google Gemini AI Insights
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Generate an executive-level fairness & compliance summary using Gemini 1.5 Flash.
                </p>
              </div>
              {!aiInsights && !loadingAi && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ position: 'relative' }}>
                    <Key size={14} color="#f472b6" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="password"
                      placeholder="Paste Gemini API Key..."
                      value={apiKey}
                      onChange={handleKeyChange}
                      style={{
                        padding: '10px 14px 10px 34px',
                        borderRadius: 10,
                        border: '1px solid rgba(236,72,153,0.3)',
                        background: 'rgba(12,8,14,0.8)',
                        color: '#f5eef2',
                        fontSize: '0.85rem',
                        width: 240,
                        outline: 'none',
                      }}
                    />
                  </div>
                  <button className="btn-primary" onClick={generateAiInsights} style={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)' }}>
                    <Sparkles size={16} /> Generate
                  </button>
                </div>
              )}
            </div>

            {loadingAi && (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <div style={{ width: 30, height: 30, border: '3px solid rgba(236,72,153,0.2)', borderTopColor: '#ec4899', borderRadius: '50%', animation: 'spin-slow 0.8s linear infinite', margin: '0 auto 12px' }} />
                <div style={{ fontSize: '0.85rem', color: '#f472b6', animation: 'glow-pulse 1.5s infinite' }}>Gemini is analyzing audit results...</div>
              </div>
            )}

            {aiError && (
              <div style={{ padding: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, color: '#fca5a5', fontSize: '0.85rem' }}>
                <AlertTriangle size={16} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
                {aiError}
              </div>
            )}

            {aiInsights && (
              <div className="animate-fade-in" style={{ padding: 20, background: 'rgba(236,72,153,0.04)', borderRadius: 12, border: '1px solid rgba(236,72,153,0.1)' }}>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem', lineHeight: 1.7, color: '#f5eef2' }}>
                  {aiInsights.split('\n').map((line, i) => {
                    if (line.startsWith('**') && line.endsWith('**')) {
                      return <strong key={i} style={{ display: 'block', color: '#f472b6', marginTop: 12, marginBottom: 4 }}>{line.replace(/\*\*/g, '')}</strong>;
                    }
                    if (line.startsWith('* ')) {
                      return <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}><span style={{ color: '#ec4899' }}>•</span> <span>{line.substring(2)}</span></div>;
                    }
                    return line.trim() ? <p key={i} style={{ marginBottom: 12 }}>{line.replace(/\*\*/g, '')}</p> : null;
                  })}
                </div>
                <div style={{ textAlign: 'right', marginTop: 16 }}>
                  <button className="btn-secondary" onClick={generateAiInsights} style={{ fontSize: '0.75rem', padding: '6px 16px' }}>Regenerate</button>
                </div>
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileText size={20} color="#f472b6" /> FairGuard AI Raw Audit Report
              </h3>
              <button className="btn-secondary" onClick={downloadReport}><Download size={16} /> Download CSV Report</button>
            </div>
            <pre style={{
              background: 'var(--bg-primary)', padding: 20, borderRadius: 12, border: '1px solid var(--border)',
              fontSize: '0.75rem', lineHeight: 1.6, color: 'var(--text-secondary)', overflow: 'auto', maxHeight: 600,
              whiteSpace: 'pre-wrap', fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            }}>
              {generateTextReport(results)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function generateTextReport(results) {
  const lines = [];
  const hr = '='.repeat(72);
  const sr = '-'.repeat(72);

  lines.push(hr);
  lines.push('  FAIRGUARD AI - COMPREHENSIVE BIAS AUDIT REPORT v2.0');
  lines.push(`  Generated: ${new Date().toISOString()}`);
  lines.push(hr);
  lines.push('');

  const info = results.dataset_info || {};
  lines.push('1. DATASET INFORMATION');
  lines.push(sr);
  lines.push(`  Rows: ${info.rows?.toLocaleString()}`);
  lines.push(`  Columns: ${info.columns} (${(info.column_names || []).join(', ')})`);
  lines.push(`  Target Variable: ${info.target}`);
  lines.push(`  Protected Attributes: ${(info.protected_attributes || []).join(', ')}`);
  lines.push('');

  const health = results.dataset_health || {};
  lines.push('2. DATA HEALTH ASSESSMENT');
  lines.push(sr);
  lines.push(`  Health Score: ${health.health_score}/100`);
  lines.push(`  Missing Data: ${health.missing_percentage}%`);
  lines.push(`  Duplicate Rows: ${health.duplicate_rows}`);
  for (const issue of health.issues || []) {
    lines.push(`  [${issue.type.toUpperCase()}] ${issue.message}`);
  }
  lines.push('');

  const score = results.overall_fairness_score || 0;
  lines.push('3. OVERALL FAIRNESS ASSESSMENT');
  lines.push(sr);
  lines.push(`  Fairness Score: ${(score * 100).toFixed(1)}%`);
  lines.push(`  Status: ${score >= 0.8 ? 'FAIR' : score >= 0.6 ? 'MODERATE BIAS' : 'SIGNIFICANT BIAS'}`);
  lines.push(`  Bias Detected: ${results.bias_detected ? 'YES' : 'NO'}`);
  lines.push('');

  lines.push('4. ATTRIBUTE-LEVEL ANALYSIS');
  lines.push(sr);
  for (const [attr, analysis] of Object.entries(results.attribute_analysis || {})) {
    lines.push(`\n  [${attr.toUpperCase()}]`);
    lines.push(`  Groups: ${Object.entries(analysis.group_counts || {}).map(([k, v]) => `${k}(${v})`).join(', ')}`);
    for (const [key, metric] of Object.entries(analysis)) {
      if (typeof metric !== 'object' || !metric.metric) continue;
      lines.push(`\n  ${metric.metric}`);
      if (metric.score != null) lines.push(`    Score: ${(metric.score * 100).toFixed(1)}% ${metric.bias_detected ? '[BIAS DETECTED]' : '[FAIR]'}`);
      if (metric.p_value != null) lines.push(`    P-value: ${metric.p_value} ${metric.bias_detected ? '[SIGNIFICANT]' : ''}`);
      if (metric.rates) {
        lines.push('    Group Rates:');
        for (const [g, r] of Object.entries(metric.rates)) lines.push(`      ${g}: ${(r * 100).toFixed(1)}%`);
      }
    }
  }
  lines.push('');

  const proxy = results.proxy_detection;
  if (proxy?.proxies?.length > 0) {
    lines.push('5. PROXY BIAS DETECTION');
    lines.push(sr);
    for (const p of proxy.proxies) {
      lines.push(`  [${p.risk.toUpperCase()}] ${p.feature} -> ${p.protected_attribute} (r=${p.correlation})`);
    }
    lines.push('');
  }

  const ti = results.theil_index;
  if (ti) {
    lines.push('6. INEQUALITY MEASURES');
    lines.push(sr);
    lines.push(`  Theil Index: ${ti.value} ${ti.bias_detected ? '[HIGH INEQUALITY]' : '[ACCEPTABLE]'}`);
    lines.push('');
  }

  lines.push('7. RECOMMENDATIONS');
  lines.push(sr);
  for (const rec of results.recommendations || []) {
    lines.push(`\n  [${rec.severity.toUpperCase()}] ${rec.title}`);
    lines.push(`  Detail: ${rec.detail}`);
    lines.push(`  Action: ${rec.action}`);
  }
  lines.push('');
  lines.push(hr);
  lines.push('  End of Report - FairGuard AI v2.0');
  lines.push(hr);

  return lines.join('\n');
}
