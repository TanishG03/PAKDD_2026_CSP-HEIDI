import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import IEMRenderer from './IEMRenderer';
import PCAScatterPlot from './PCAScatterPlot';
import ParallelLinesVis from './ParallelLinesVis';

/**
 * IEMViewer — Container component that:
 *   1. Fetches block-level IEM data from /analyze_study
 *   2. Renders the expression legend with global highlight controls
 *   3. Delegates the SVG rendering to IEMRenderer (D3)
 */
export default function IEMViewer({ dataset }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [highlightedExpr, setHighlightedExpr] = useState(null);
  const [showScatterDrawer, setShowScatterDrawer] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isParallelFullscreen, setIsParallelFullscreen] = useState(false);

  // Parallel lines state

  const [parallelData, setParallelData] = useState(null);
  const [parallelLoading, setParallelLoading] = useState(false);
  const [parallelC1, setParallelC1] = useState(null);
  const [parallelC2, setParallelC2] = useState(null);

  // Highlighting/selection state for subspace & pairs
  const [hoveredSubspaceId, setHoveredSubspaceId] = useState(null);
  const [selectedSubspaceId, setSelectedSubspaceId] = useState(null);
  const [hoveredPair, setHoveredPair] = useState(null);
  const [selectedPair, setSelectedPair] = useState(null);

  // Reset selections when parallel lines data reload or dataset changes
  const resetParallelSelections = useCallback(() => {
    setHoveredSubspaceId(null);
    setSelectedSubspaceId(null);
    setHoveredPair(null);
    setSelectedPair(null);
  }, []);

  // Compute active highlight pairs to be passed to IEMRenderer
  const activePair = hoveredPair || selectedPair;
  const activeSubspaceId = hoveredSubspaceId !== null ? hoveredSubspaceId : selectedSubspaceId;

  let highlightedPairs = null;
  if (activePair) {
    highlightedPairs = [activePair];
  } else if (activeSubspaceId !== null && parallelData?.subspaces) {
    const sub = parallelData.subspaces.find(s => s.subspace_id === activeSubspaceId);
    if (sub) {
      highlightedPairs = sub.lines.map(l => l.pair);
    }
  }

  // ---- Fetch study IEM data from backend ----
  useEffect(() => {
    setLoading(true);
    setError(null);
    setHighlightedExpr(null);
    axios
      .get(`/data/${dataset}.json`)
      .then((r) => {
        if (r.data?.status === 'success') {
          setData(r.data);
        } else {
          setError(r.data?.message || 'Unknown error');
        }
        setLoading(false);
      })
      .catch((e) => {
        setError(
          'Dataset data not found. The pre-computed JSON for this dataset is missing.'
        );
        setLoading(false);
      });
  }, [dataset]);

  // Fetch parallel lines data when IEM data loads or cluster pair changes
  useEffect(() => {
    if (!data?.cluster_ids || data.cluster_ids.length < 2) return;
    const c1 = parallelC1 ?? data.cluster_ids[0];
    const c2 = parallelC2 ?? data.cluster_ids[1];
    if (c1 === c2) return;
    if (parallelC1 === null) setParallelC1(c1);
    if (parallelC2 === null) setParallelC2(c2);

    setParallelLoading(true);
    resetParallelSelections();
    axios
      .get(`/data/${dataset}_parallel_${c1}_${c2}.json`)
      .then((r) => {
        if (r.data?.status === 'success') setParallelData(r.data);
        else setParallelData(null);
        setParallelLoading(false);
      })
      .catch(() => {
        // NBA and other datasets with too many clusters skip parallel lines
        setParallelData(null);
        setParallelLoading(false);
      });
  }, [dataset, data, parallelC1, parallelC2, resetParallelSelections]);

  // Reset cluster pair selection when dataset changes
  useEffect(() => {
    setParallelC1(null);
    setParallelC2(null);
    setParallelData(null);
    resetParallelSelections();
  }, [dataset, resetParallelSelections]);

  if (loading)
    return (
      <div
        className="iem-container"
        style={{
          minHeight: 300,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            className="animate-pulse"
            style={{ fontSize: '2rem', marginBottom: 12 }}
          >
            ⬡
          </div>
          <p>Loading dataset…</p>
          <p
            style={{
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              marginTop: 6,
            }}
          >
            Fetching pre-computed IEM data
          </p>
        </div>
      </div>
    );

  if (error)
    return (
      <div
        className="iem-container"
        style={{
          minHeight: 200,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div className="callout callout-warning" style={{ width: '100%' }}>
          <strong>⚠ Backend error</strong>
          <p style={{ marginTop: 8, fontSize: '0.85rem' }}>{error}</p>
        </div>
      </div>
    );

  if (!data?.blocks?.length)
    return (
      <div className="iem-container" style={{ padding: 24 }}>
        <p>No IEM data received from backend.</p>
      </div>
    );

  const {
    blocks,
    cluster_ids: clusterIds,
    cluster_names: clusterNames,
    expr_color_map: exprColorMap,
    legend,
    zoom_pixels: zoomPixels,
    cluster_bounds: clusterBounds,
    feature_names: featureNames,
    pca_points: pcaPoints,
  } = data;

  return (
    <>
      {/* ---- Expression Legend & Drawer Trigger ---- */}
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h4 style={{ margin: 0 }}>Expression Legend</h4>
        {pcaPoints?.length > 0 && (
          <button
            onClick={() => setShowScatterDrawer(true)}
            style={{
              background: 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '6px 14px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 8px rgba(59, 130, 246, 0.25)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => e.target.style.filter = 'brightness(1.1)'}
            onMouseLeave={(e) => e.target.style.filter = 'brightness(1.0)'}
          >
            <span>📊</span> View 2D PCA Scatter Plot
          </button>
        )}
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(legend || []).map((le) => {
            const isActive = highlightedExpr === le.expr;
            return (
              <button
                key={le.expr}
                className="legend-btn"
                data-expr={le.expr}
                onClick={() =>
                  setHighlightedExpr((prev) =>
                    prev === le.expr ? null : le.expr
                  )
                }
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 20,
                  cursor: 'pointer',
                  border: `1.5px solid ${isActive ? 'white' : le.color}`,
                  background: isActive ? le.color : `${le.color}22`,
                  color: isActive ? 'white' : le.color,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono)',
                  transition: 'all 0.15s',
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    background: le.color,
                    flexShrink: 0,
                  }}
                />
                {le.expr}
                <span
                  style={{
                    fontSize: '0.65rem',
                    opacity: 0.6,
                    marginLeft: 2,
                  }}
                >
                  ({le.count})
                </span>
              </button>
            );
          })}
          {highlightedExpr && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setHighlightedExpr(null)}
              style={{ fontSize: '0.78rem' }}
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* ---- Highlight status bar ---- */}
      {highlightedExpr && (
        <div className="callout" style={{ marginBottom: 12, fontSize: '0.85rem' }}>
          <strong style={{ color: exprColorMap[highlightedExpr] || 'var(--accent)' }}>
            {highlightedExpr}
          </strong>{' '}
          is highlighted across all blocks. Dimmed blocks use different
          expressions. Click any block or legend item to change. Double-click a
          block to zoom in.
        </div>
      )}

      {/* ---- Main Visualizations Layout (IEM & Parallel Lines side-by-side) ---- */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 32,
          alignItems: 'flex-start',
          marginTop: 16,
        }}
      >
        {/* Left Column: IEM Matrix Vis */}
        <div style={{ flex: isExpanded ? '1 1 750px' : '1 1 540px', maxWidth: isExpanded ? '750px' : '560px', transition: 'all 0.25s ease' }}>
          <h3
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontWeight: 600,
              margin: '0 0 12px 0',
            }}
          >
            IEM Multi-Subspace Grid
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', height: '28px', marginBottom: 14 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              View Mode:
            </span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginLeft: 8 }}>
              Symmetric Multi-Subspace Matrix Grid
            </span>
          </div>

          <p
            style={{
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              marginBottom: 12,
              lineHeight: 1.5,
            }}
          >
            Visualizes the minimal multi-subspace profile of the data. Hover over block cells to view local details. Double-click any block cell to zoom in on individual interaction blocks.
          </p>

          <div className="iem-container">
            <IEMRenderer
              blocks={blocks}
              clusterIds={clusterIds}
              clusterNames={clusterNames}
              exprColorMap={exprColorMap}
              legend={legend}
              zoomPixels={zoomPixels}
              clusterBounds={clusterBounds}
              featureNames={featureNames}
              highlightedExpr={highlightedExpr}
              onHighlight={setHighlightedExpr}
              nSamples={data.n_samples}
              isExpanded={isExpanded}
              onToggleFullscreen={() => setIsFullscreen(true)}
              highlightedPairs={highlightedPairs}
            />
          </div>

          {/* Feature names reference */}
          {featureNames?.length > 0 && (
            <div
              style={{
                marginTop: 14,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              {featureNames.map((f, i) => (
                <span
                  key={i}
                  className="badge"
                  style={{
                    background: 'var(--bg-panel)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.72rem',
                  }}
                >
                  F{i}: {f}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Parallel Lines Visualization Panel */}
        {clusterIds?.length >= 2 && (
          <div style={{ flex: isExpanded ? '1 1 966px' : '1 1 776px', maxWidth: isExpanded ? '966px' : '776px', transition: 'all 0.25s ease' }}>
            <h3
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                color: 'var(--text-primary)',
                fontSize: '1rem',
                fontWeight: 600,
                margin: '0 0 12px 0',
              }}
            >
              Parallel Line Visualization (Subspace Links)
            </h3>

            <div style={{ animation: 'fadeIn 0.2s ease' }}>
              {/* Cluster pair selector */}
              <div
                className="parallel-cluster-selector"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 14,
                  flexWrap: 'wrap',
                  height: '28px',
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Cluster Pair:
                </span>
                <select
                  value={parallelC1 ?? ''}
                  onChange={(e) => setParallelC1(parseInt(e.target.value))}
                  style={{
                    background: 'var(--bg-panel)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  {clusterIds.map((cid) => (
                    <option key={cid} value={cid} disabled={cid === parallelC2}>
                      {clusterNames?.[cid] || `Cluster ${cid}`}
                    </option>
                  ))}
                </select>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>↔</span>
                <select
                  value={parallelC2 ?? ''}
                  onChange={(e) => setParallelC2(parseInt(e.target.value))}
                  style={{
                    background: 'var(--bg-panel)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  {clusterIds.map((cid) => (
                    <option key={cid} value={cid} disabled={cid === parallelC1}>
                      {clusterNames?.[cid] || `Cluster ${cid}`}
                    </option>
                  ))}
                </select>

                {(selectedPair || selectedSubspaceId !== null) && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={resetParallelSelections}
                    style={{ fontSize: '0.78rem', marginLeft: 8 }}
                  >
                    ✕ Clear Selection
                  </button>
                )}
              </div>

              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  marginBottom: 12,
                  lineHeight: 1.5,
                }}
              >
                Subspace connections between selected clusters. Hover/click vertical axes or legend items to
                select subspaces. Hover/click diagonal lines to select specific point pairs.
              </p>

              {parallelLoading ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                  <span className="animate-pulse" style={{ fontSize: '1.5rem' }}>⬡</span>
                  <p style={{ marginTop: 8, fontSize: '0.82rem' }}>Computing parallel lines…</p>
                </div>
              ) : (
                <ParallelLinesVis
                  data={parallelData}
                  clusterNames={clusterNames}
                  selectedSubspaceId={selectedSubspaceId}
                  hoveredSubspaceId={hoveredSubspaceId}
                  selectedPair={selectedPair}
                  hoveredPair={hoveredPair}
                  onHoverSubspace={setHoveredSubspaceId}
                  onSelectSubspace={setSelectedSubspaceId}
                  onHoverPair={setHoveredPair}
                  onSelectPair={setSelectedPair}
                  isExpanded={isExpanded}
                  onToggleFullscreen={() => setIsParallelFullscreen(true)}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Vertical Tab on right edge of screen */}
      {pcaPoints?.length > 0 && (
        <button
          onClick={() => setShowScatterDrawer(prev => !prev)}
          style={{
            position: 'fixed',
            right: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 1000,
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderTopLeftRadius: 8,
            borderBottomLeftRadius: 8,
            padding: '12px 10px',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '-4px 0 16px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            writingMode: 'vertical-rl',
            textOrientation: 'mixed',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => e.target.style.filter = 'brightness(1.1)'}
          onMouseLeave={(e) => e.target.style.filter = 'brightness(1.0)'}
        >
          <span>📊</span> 2D PCA Scatter Plot
        </button>
      )}

      {/* Slide-out Scatter Plot Drawer */}
      {pcaPoints?.length > 0 && (
        <>
          {showScatterDrawer && (
            <div
              onClick={() => setShowScatterDrawer(false)}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                background: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(3px)',
                zIndex: 1999,
                animation: 'fadeIn 0.2s ease',
              }}
            />
          )}
          <div
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              width: '480px',
              height: '100vh',
              background: 'var(--bg-card)',
              borderLeft: '1px solid var(--border)',
              boxShadow: '-8px 0 32px rgba(0,0,0,0.6)',
              transform: showScatterDrawer ? 'translateX(0)' : 'translateX(100%)',
              transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              zIndex: 2000,
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Drawer Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Dataset 2D Scatter Plot (PCA)
              </h3>
              <button
                onClick={() => setShowScatterDrawer(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '1.1rem',
                  outline: 'none',
                }}
                title="Close Drawer"
              >
                ✕
              </button>
            </div>
            
            {/* Drawer Content */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5 }}>
                This PCA projection maps the multi-dimensional dataset down to
                two principal component axes. Points are colored by their true cluster
                class (matching row/column cluster labels). Hover over any point to inspect its values.
              </p>
              <PCAScatterPlot
                pcaPoints={pcaPoints}
                clusterNames={clusterNames}
              />
            </div>
          </div>
        </>
      )}

      {/* ---- Fullscreen Lightbox Modal ---- */}
      {isFullscreen && (
        <div className="iem-modal-backdrop" onClick={() => setIsFullscreen(false)}>
          <div className="iem-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="iem-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                  IEM High-Resolution View
                </h2>
                <span className="badge badge-accent">Fullscreen</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setIsFullscreen(false)}
                style={{ padding: '4px 10px', fontSize: '0.9rem', minHeight: 0 }}
              >
                ✕ Close
              </button>
            </div>

            <div className="iem-modal-body">
              {/* Left Column: Large-scale D3 matrix */}
              <div className="iem-modal-viz-pane">
                <IEMRenderer
                  blocks={blocks}
                  clusterIds={clusterIds}
                  clusterNames={clusterNames}
                  exprColorMap={exprColorMap}
                  legend={legend}
                  zoomPixels={zoomPixels}
                  clusterBounds={clusterBounds}
                  featureNames={featureNames}
                  highlightedExpr={highlightedExpr}
                  onHighlight={setHighlightedExpr}
                  nSamples={data.n_samples}
                  isFullscreen={true}
                />
              </div>

              {/* Right Column: Interaction panel */}
              <div className="iem-modal-info-pane">
                <div>
                  <h4 style={{ marginBottom: 12, fontSize: '0.8rem', letterSpacing: '0.05em' }}>Expression Legend</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.4 }}>
                    Click an expression to highlight it across the matrix. Hover over cells to see value distributions.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {(legend || []).map((le) => {
                      const isActive = highlightedExpr === le.expr;
                      return (
                        <button
                          key={le.expr}
                          className="legend-btn"
                          data-expr={le.expr}
                          onClick={() =>
                            setHighlightedExpr((prev) =>
                              prev === le.expr ? null : le.expr
                            )
                          }
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 20,
                            cursor: 'pointer',
                            border: `1.5px solid ${isActive ? 'white' : le.color}`,
                            background: isActive ? le.color : `${le.color}22`,
                            color: isActive ? 'white' : le.color,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            fontFamily: 'var(--font-mono)',
                            transition: 'all 0.15s',
                          }}
                        >
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 2,
                              background: le.color,
                              flexShrink: 0,
                            }}
                          />
                          {le.expr}
                          <span
                            style={{
                              fontSize: '0.65rem',
                              opacity: 0.6,
                              marginLeft: 2,
                            }}
                          >
                            ({le.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {highlightedExpr && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setHighlightedExpr(null)}
                      style={{ fontSize: '0.78rem', marginTop: 12 }}
                    >
                      ✕ Clear Highlight
                    </button>
                  )}
                </div>

                <div className="callout" style={{ fontSize: '0.8rem', padding: '12px 14px' }}>
                  <strong style={{ fontSize: '0.85rem' }}>Viewport Navigation</strong>
                  <ul style={{ paddingLeft: 16, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    <li><strong>Scroll wheel:</strong> zoom in/out of matrix.</li>
                    <li><strong>Click & drag:</strong> pan around the zoomed view.</li>
                    <li><strong>Double-click cell:</strong> zoom to block detail view.</li>
                    <li>Use <code>⟲</code> button in the floating toolbar to reset view.</li>
                  </ul>
                </div>

                {featureNames?.length > 0 && (
                  <div>
                    <h4 style={{ marginBottom: 8, fontSize: '0.8rem', letterSpacing: '0.05em' }}>Features</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {featureNames.map((f, i) => (
                        <span
                          key={i}
                          className="badge"
                          style={{
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-secondary)',
                            fontSize: '0.7rem',
                            textTransform: 'none',
                          }}
                        >
                          F{i}: {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ---- Parallel Lines Fullscreen Lightbox Modal ---- */}
      {isParallelFullscreen && (
        <div className="iem-modal-backdrop" onClick={() => setIsParallelFullscreen(false)}>
          <div className="iem-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="iem-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                  Parallel Line Links High-Resolution View
                </h2>
                <span className="badge badge-accent">Fullscreen</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setIsParallelFullscreen(false)}
                style={{ padding: '4px 10px', fontSize: '0.9rem', minHeight: 0 }}
              >
                ✕ Close
              </button>
            </div>

            <div className="iem-modal-body">
              {/* Left Column: Large-scale D3 parallel lines plot */}
              <div className="iem-modal-viz-pane" style={{ flex: '1 1 auto', overflow: 'hidden' }}>
                <ParallelLinesVis
                  data={parallelData}
                  clusterNames={clusterNames}
                  selectedSubspaceId={selectedSubspaceId}
                  hoveredSubspaceId={hoveredSubspaceId}
                  selectedPair={selectedPair}
                  hoveredPair={hoveredPair}
                  onHoverSubspace={setHoveredSubspaceId}
                  onSelectSubspace={setSelectedSubspaceId}
                  onHoverPair={setHoveredPair}
                  onSelectPair={setSelectedPair}
                  isExpanded={isExpanded}
                  isFullscreen={true}
                />
              </div>

              {/* Right Column: Interaction details and legend */}
              <div className="iem-modal-info-pane" style={{ width: 280, flexShrink: 0, overflowY: 'auto' }}>
                <div>
                  <h4 style={{ marginBottom: 12, fontSize: '0.8rem', letterSpacing: '0.05em' }}>Subspace Selection</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.4 }}>
                    Click an axis or legend item below to highlight that subspace. Hover or click connection lines to select specific point pairs.
                  </p>
                  
                  {/* Reset Selection Button */}
                  {(selectedPair || selectedSubspaceId !== null) && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={resetParallelSelections}
                      style={{ fontSize: '0.78rem', marginBottom: 16 }}
                    >
                      ✕ Clear Selection
                    </button>
                  )}
                </div>

                {/* Subspaces List (React Legend) */}
                <div>
                  <h4 style={{ marginBottom: 8, fontSize: '0.8rem', letterSpacing: '0.05em' }}>Subspace Dimensions</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(parallelData?.subspaces || []).map((s) => {
                      const isSubActive = (hoveredSubspaceId !== null ? hoveredSubspaceId : selectedSubspaceId) === s.subspace_id;
                      const legendOpacity = (hoveredSubspaceId !== null || selectedSubspaceId !== null) ? (isSubActive ? 1.0 : 0.15) : 1.0;
                      const isSelected = selectedSubspaceId === s.subspace_id;

                      return (
                        <div
                          key={s.subspace_id}
                          onMouseEnter={() => setHoveredSubspaceId(s.subspace_id)}
                          onMouseLeave={() => setHoveredSubspaceId(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPair(null);
                            setSelectedSubspaceId(isSelected ? null : s.subspace_id);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            cursor: 'pointer',
                            opacity: legendOpacity,
                            transition: 'all 0.15s ease',
                            padding: '6px 8px',
                            borderRadius: 6,
                            border: isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'none',
                          }}
                        >
                          <span
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 2,
                              background: s.color,
                              marginTop: 3,
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span 
                              style={{ 
                                fontSize: '0.78rem', 
                                fontFamily: "'JetBrains Mono', monospace", 
                                color: 'var(--text-secondary)', 
                                wordBreak: 'break-word', 
                                lineHeight: '1.2', 
                                fontWeight: isSelected ? 600 : 400 
                              }}
                            >
                              {s.dims_label}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              (Freq: {s.frequency})
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="callout" style={{ fontSize: '0.8rem', padding: '12px 14px', marginTop: 12 }}>
                  <strong style={{ fontSize: '0.85rem' }}>Visual Controls</strong>
                  <ul style={{ paddingLeft: 16, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    <li><strong>Scroll wheel / drag:</strong> Zoom and pan around parallel coordinates space.</li>
                    <li>Use <code>⟲</code> button in the floating toolbar to reset view.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
