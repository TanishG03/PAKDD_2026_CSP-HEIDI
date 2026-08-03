import { useState } from 'react';
import IEMViewer from './components/IEMViewer';

const DATASETS = [
  { id: 'iris', label: 'Iris Flower Dataset' },
  { id: 'seeds', label: 'Wheat Seeds Dataset' },
  { id: 'penguins', label: 'Palmer Penguins Dataset' },
  { id: 'ecoli', label: 'E.Coli Dataset (8-class)' },
  { id: 'ecoli_4data', label: 'E.Coli Dataset (4-class)' },
  { id: 'wine', label: 'Wine Quality Dataset' },
  { id: 'glass', label: 'Glass Identification Dataset' },
  { id: 'diabetes', label: 'Diabetes Diagnostics Dataset' },
  { id: 'nba', label: 'NBA Players Dataset' },
  { id: 'breast_cancer', label: 'Breast Cancer Dataset' },
  { id: 'synthetic', label: 'Synthetic Subspace Dataset' },
  { id: 'synthetic_ideal', label: 'Synthetic Ideal IEM Dataset' },
  { id: 'synthetic_type1', label: 'Synthetic Type 1 (Global Shared)' },
  { id: 'synthetic_type2', label: 'Synthetic Type 2 (Complex Pairwise)' },
  { id: 'synthetic_type3', label: 'Synthetic Type 3 (Combination)' },
];

export default function App() {
  const [selectedDataset, setSelectedDataset] = useState('iris');

  return (
    <div className="study-shell">
      {/* ---- Premium Header ---- */}
      <header className="study-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="study-logo" style={{ fontSize: '1.25rem' }}>
            CSP-HEIDI Visual Analytics
          </div>
          <span
            className="badge"
            style={{
              background: 'rgba(255,255,255,0.06)',
              color: 'var(--accent)',
              borderColor: 'rgba(255,255,255,0.1)',
              fontSize: '0.72rem',
              fontWeight: 600,
            }}
          >
            IEM Dashboard
          </span>
        </div>

        {/* Dataset Dropdown Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <label
            htmlFor="dataset-select"
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            Select Dataset:
          </label>
          <select
            id="dataset-select"
            value={selectedDataset}
            onChange={(e) => setSelectedDataset(e.target.value)}
            style={{
              background: 'var(--bg-panel)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          >
            {DATASETS.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* ---- Main Dashboard Panel ---- */}
      <main className="study-body" style={{ padding: '24px', width: '100%', maxWidth: '100%' }}>
        <div className="card" style={{ padding: '24px', minHeight: '500px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '12px',
              marginBottom: '20px',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              Interpretable Expression Matrix (IEM)
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Current Dataset: <code>{selectedDataset}</code>
            </p>
          </div>

          {/* Render our interactive D3 IEM visualization directly */}
          <IEMViewer dataset={selectedDataset} />
        </div>
      </main>
    </div>
  );
}
