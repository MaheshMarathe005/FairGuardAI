import { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import Landing from './components/Landing';
import DataExplorer from './components/DataExplorer';
import Dashboard from './components/Dashboard';

const API = '/api';

export default function App() {
  const [step, setStep] = useState(0);
  const [samples, setSamples] = useState([]);
  const [dataset, setDataset] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const auditConfig = useRef({ target: '', protectedAttrs: [] });

  useEffect(() => {
    fetch(`${API}/samples`)
      .then(r => r.json())
      .then(data => setSamples(data.samples || []))
      .catch(() => {});
  }, []);

  const loadSample = async (name) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/samples/${name}`);
      const data = await res.json();
      setDataset(data);
      setStep(1);
    } catch (e) {
      setError('Failed to load sample dataset');
    }
    setLoading(false);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Upload failed');
      setDataset(data);
      setStep(1);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const runAudit = async (target, protectedAttrs) => {
    if (!dataset) return;
    setLoading(true);
    setError(null);
    auditConfig.current = { target, protectedAttrs };
    try {
      const params = new URLSearchParams({ target });
      if (protectedAttrs) {
        protectedAttrs.forEach(a => params.append('protected_attrs', a));
      }
      const res = await fetch(`${API}/audit/${dataset.id}?${params}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Audit failed');
      setResults(data);
      setStep(2);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const reset = () => {
    setStep(0);
    setDataset(null);
    setResults(null);
    setError(null);
  };

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header step={step} onReset={reset} />

      {error && (
        <div style={{
          maxWidth: 800,
          margin: '16px auto',
          padding: '12px 20px',
          background: 'rgba(239,68,68,0.1)',
          border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: 12,
          color: '#fca5a5',
          fontSize: '0.9rem',
          textAlign: 'center',
        }}>
          {error}
        </div>
      )}

      {step === 0 && (
        <Landing
          samples={samples}
          onLoadSample={loadSample}
          onFileUpload={handleFileUpload}
          loading={loading}
        />
      )}

      {step === 1 && dataset && (
        <DataExplorer
          dataset={dataset}
          onRunAudit={runAudit}
          loading={loading}
        />
      )}

      {step === 2 && results && (
        <Dashboard
          results={results}
          onBack={() => setStep(1)}
          datasetId={dataset?.id}
          target={auditConfig.current.target}
          protectedAttrs={auditConfig.current.protectedAttrs || results.dataset_info?.protected_attributes}
        />
      )}

      <footer style={{
        textAlign: 'center',
        padding: '28px 24px',
        borderTop: '1px solid var(--border)',
        color: 'var(--text-secondary)',
        fontSize: '0.78rem',
      }}>
        FairGuard AI v2.0 &mdash; Ensuring fairness in automated decisions &middot; 10+ Fairness Metrics &middot; Real-time Debiasing
      </footer>
    </div>
  );
}
