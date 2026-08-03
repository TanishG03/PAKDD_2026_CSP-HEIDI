/**
 * StaticVizViewer — shows a pre-generated static image (PCA / t-SNE)
 * with click-to-zoom and axis annotation.
 */
import { useState } from 'react';

export default function StaticVizViewer({ condition, dataset }) {
  const imagePath = `/viz/${condition.toLowerCase()}_${dataset}.png`;
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <div className="iem-container" style={{ minHeight: 300, position: 'relative' }}>
        <img
          src={imagePath}
          alt={`${condition} visualization for ${dataset} dataset`}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            borderRadius: 8,
            cursor: 'zoom-in',
            transition: 'transform 0.2s',
          }}
          onClick={() => setZoomed(true)}
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
        <div
          style={{
            display: 'none',
            minHeight: 300,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: 12,
            padding: 32,
          }}
        >
          <span style={{ fontSize: '2.5rem' }}>🖼️</span>
          <p style={{ textAlign: 'center' }}>
            {condition} plot for <code>{dataset}</code>
            <br />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Expected at: <code>{imagePath}</code>
            </span>
          </p>
          <div
            className="callout"
            style={{ maxWidth: 360, fontSize: '0.82rem', textAlign: 'left' }}
          >
            To generate: run <code>python3 generate_baselines.py</code> in the
            backend directory.
          </div>
        </div>

        {/* Annotation overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            right: 8,
            display: 'flex',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          <span
            className="badge"
            style={{
              background: 'rgba(0,0,0,0.6)',
              color: 'var(--text-secondary)',
              border: 'none',
              fontSize: '0.68rem',
              backdropFilter: 'blur(4px)',
            }}
          >
            {condition === 'PCA'
              ? '2D principal components'
              : 't-SNE non-linear embedding'}
          </span>
          <span
            className="badge"
            style={{
              background: 'rgba(0,0,0,0.6)',
              color: 'var(--text-secondary)',
              border: 'none',
              fontSize: '0.68rem',
              backdropFilter: 'blur(4px)',
            }}
          >
            Click to enlarge
          </span>
        </div>
      </div>

      {/* Zoom modal */}
      {zoomed && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(6px)',
            cursor: 'zoom-out',
          }}
          onClick={() => setZoomed(false)}
        >
          <img
            src={imagePath}
            alt={`${condition} visualization for ${dataset} dataset (zoomed)`}
            style={{
              maxWidth: '90vw',
              maxHeight: '90vh',
              borderRadius: 12,
              boxShadow: '0 8px 48px rgba(0,0,0,0.6)',
            }}
          />
        </div>
      )}
    </>
  );
}
