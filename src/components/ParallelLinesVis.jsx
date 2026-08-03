import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

/**
 * ParallelLinesVis — D3 raw parallel-line visualization with interactive zoom/pan
 * and a separate HTML-based legend box on the right.
 */
export default function ParallelLinesVis({
  data,
  clusterNames,
  selectedSubspaceId,
  hoveredSubspaceId,
  selectedPair,
  hoveredPair,
  onHoverSubspace,
  onSelectSubspace,
  onHoverPair,
  onSelectPair,
  isExpanded,
  isFullscreen,
  onToggleFullscreen,
}) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const zoomBehaviorRef = useRef(null);

  const subspaces = data?.subspaces || [];
  const activeSubId = hoveredSubspaceId !== null ? hoveredSubspaceId : selectedSubspaceId;
  const activePr = hoveredPair || selectedPair;

  // Initialize D3 zoom behavior
  useEffect(() => {
    if (!svgRef.current) return;

    const zoom = d3.zoom()
      .scaleExtent([1, 10])
      .on('zoom', (event) => {
        d3.select(svgRef.current)
          .selectAll('.zoom-container')
          .attr('transform', event.transform);
      });

    zoomBehaviorRef.current = zoom;
  }, []);

  // Reset zoom transforms when data or viewport size changes
  useEffect(() => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  }, [data, isExpanded]);

  // Programmatic zoom handlers
  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.scaleBy, 1 / 1.3);
    }
  };

  const handleZoomReset = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  useEffect(() => {
    if (!svgRef.current || !subspaces.length) return;

    const c1 = data.cluster1;
    const c2 = data.cluster2;
    const c1Name = clusterNames?.[c1] || `C${c1}`;
    const c2Name = clusterNames?.[c2] || `C${c2}`;

    // Collect ALL positions across ALL subspaces to compute global bounds
    let allX = [];
    let allY = [];
    subspaces.forEach((s) => {
      s.lines.forEach((l) => {
        allX.push(l.left.x, l.right.x);
        allY.push(l.left.y, l.right.y);
      });
    });

    if (allX.length === 0) return;

    const xMin = d3.min(allX);
    const xMax = d3.max(allX);
    const yMin = d3.min(allY);
    const yMax = d3.max(allY);
    const yRange = yMax - yMin || 1;

    // Dimensions matching the IEM Matrix exactly
    const width = isFullscreen ? 1100 : (isExpanded ? 750 : 560);
    const height = isFullscreen ? 1100 : (isExpanded ? 750 : 560);
    
    // Reduced right margin (50 instead of 180) to maximize plotting area width!
    const margin = { top: 60, right: 50, bottom: 50, left: 50 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const xScale = d3.scaleLinear()
      .domain([xMin - Math.abs(xMin) * 0.15, xMax + Math.abs(xMax) * 0.15])
      .range([0, innerW]);

    const yScale = d3.scaleLinear()
      .domain([yMin - 1, yMax + 1])
      .range([innerH, 0]);

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', width).attr('height', height);

    // Root click to clear all selection
    svg.on('click', () => {
      onSelectSubspace?.(null);
      onSelectPair?.(null);
    });

    // Attach zoom behavior
    if (zoomBehaviorRef.current) {
      svg.call(zoomBehaviorRef.current);
      svg.on('dblclick.zoom', null); // disable double-click zoom
    }

    // Zoomable group
    const zoomG = svg.append('g').attr('class', 'zoom-container');

    const g = zoomG.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const tooltip = d3.select(tooltipRef.current);

    // ---- Center dashed vertical line (x=0) ----
    g.append('line')
      .attr('x1', xScale(0)).attr('y1', 0)
      .attr('x2', xScale(0)).attr('y2', innerH)
      .attr('stroke', 'rgba(255,255,255,0.2)')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '5,5');

    // ---- Y-span for axis lines ----
    const ySpanTop = yScale(yMax + 1);
    const ySpanBot = yScale(yMin - 1);

    // ---- Draw each subspace ----
    subspaces.forEach((s) => {
      const color = s.color;
      const xL = xScale(s.axis.x_left);
      const xR = xScale(s.axis.x_right);
      const nn_k = 10; // for line width normalization

      const isSubActive = activeSubId === s.subspace_id;
      const axisOpacity = activeSubId !== null ? (isSubActive ? 0.9 : 0.08) : 0.35;
      const axisWidth = isSubActive ? 2.5 : 1;

      // Vertical axis lines
      g.append('line')
        .attr('x1', xL).attr('y1', ySpanTop)
        .attr('x2', xL).attr('y2', ySpanBot)
        .attr('stroke', color)
        .attr('stroke-width', axisWidth)
        .attr('opacity', axisOpacity);

      g.append('line')
        .attr('x1', xR).attr('y1', ySpanTop)
        .attr('x2', xR).attr('y2', ySpanBot)
        .attr('stroke', color)
        .attr('stroke-width', axisWidth)
        .attr('opacity', axisOpacity);

      // Transparent hover target lines
      const targetWidth = 16;
      [xL, xR].forEach((xPos) => {
        g.append('line')
          .attr('x1', xPos).attr('y1', ySpanTop)
          .attr('x2', xPos).attr('y2', ySpanBot)
          .attr('stroke', 'transparent')
          .attr('stroke-width', targetWidth)
          .attr('cursor', 'pointer')
          .on('mouseenter', (event) => {
            event.stopPropagation();
            onHoverSubspace?.(s.subspace_id);
          })
          .on('mouseleave', (event) => {
            event.stopPropagation();
            onHoverSubspace?.(null);
          })
          .on('click', (event) => {
            event.stopPropagation();
            onSelectPair?.(null);
            onSelectSubspace?.(selectedSubspaceId === s.subspace_id ? null : s.subspace_id);
          });
      });

      // Draw connection lines
      const subG = g.append('g').attr('class', `sub-${s.subspace_id}`);

      // First pass: lines
      s.lines.forEach((lineData, j) => {
        const lx = xScale(lineData.left.x);
        const ly = yScale(lineData.left.y);
        const rx = xScale(lineData.right.x);
        const ry = yScale(lineData.right.y);

        const baseLw = 1.0 + (lineData.intersect / nn_k) * 3.0;

        const isThisSub = activeSubId === s.subspace_id;
        const isThisPair = activePr && activePr[0] === lineData.pair[0] && activePr[1] === lineData.pair[1];

        let strokeOpacity = 0.7;
        let strokeColor = color;
        let strokeWidth = baseLw;

        if (activePr) {
          if (isThisPair) {
            strokeOpacity = 1.0;
            strokeColor = '#ffffff';
            strokeWidth = baseLw + 3.0;
          } else {
            strokeOpacity = 0.04;
          }
        } else if (activeSubId !== null) {
          if (isThisSub) {
            strokeOpacity = 0.9;
            strokeWidth = baseLw + 1.2;
          } else {
            strokeOpacity = 0.04;
          }
        }

        subG.append('line')
          .attr('x1', lx).attr('y1', ly)
          .attr('x2', rx).attr('y2', ry)
          .attr('stroke', strokeColor)
          .attr('stroke-width', strokeWidth)
          .attr('opacity', strokeOpacity)
          .attr('cursor', 'pointer')
          .on('mouseenter', function (event) {
            event.stopPropagation();
            onHoverPair?.(lineData.pair);
            tooltip.style('display', 'block').html(
              `<div style="font-weight:600;color:${color}">Subspace ${s.dims_label}</div>` +
              `<div style="margin-top:4px;font-size:0.75rem;opacity:0.95;">` +
              `Left Node: #${lineData.pair[0]} (y=${lineData.left.y.toFixed(2)})<br/>` +
              `Right Node: #${lineData.pair[1]} (y=${lineData.right.y.toFixed(2)})<br/>` +
              `Distance: ${lineData.dist.toFixed(4)}<br/>` +
              `SNN Intersection: ${lineData.intersect}</div>`
            );
          })
          .on('mousemove', function (event) {
            tooltip.style('left', event.pageX + 14 + 'px').style('top', event.pageY - 10 + 'px');
          })
          .on('mouseleave', function (event) {
            event.stopPropagation();
            onHoverPair?.(null);
            tooltip.style('display', 'none');
          })
          .on('click', function (event) {
            event.stopPropagation();
            onSelectSubspace?.(null);
            onSelectPair?.(selectedPair && selectedPair[0] === lineData.pair[0] && selectedPair[1] === lineData.pair[1] ? null : lineData.pair);
          });

        // Distance labels (bbox)
        if (j < 5 || lineData.intersect > nn_k / 2) {
          const mx = (lx + rx) / 2;
          const my = (ly + ry) / 2;

          let labelOpacity = 1.0;
          if (activePr) {
            labelOpacity = isThisPair ? 1.0 : 0.04;
          } else if (activeSubId !== null) {
            labelOpacity = isThisSub ? 1.0 : 0.04;
          }

          const labelGroup = subG.append('g')
            .attr('opacity', labelOpacity)
            .style('pointer-events', 'none');

          labelGroup.append('rect')
            .attr('x', mx - 18).attr('y', my - 7)
            .attr('width', 36).attr('height', 14)
            .attr('rx', 3)
            .attr('fill', 'rgba(255,255,255,0.85)')
            .attr('stroke', color)
            .attr('stroke-width', 0.5);

          labelGroup.append('text')
            .attr('x', mx).attr('y', my + 3)
            .attr('text-anchor', 'middle')
            .attr('font-size', 7)
            .attr('font-family', "'JetBrains Mono', monospace")
            .attr('fill', '#333')
            .text(lineData.dist.toFixed(2));
        }
      });

      // Second pass: Draw unique left and right points. Highlight end-points if active pair matches.
      const leftPoints = new Map();
      const rightPoints = new Map();

      s.lines.forEach((lineData) => {
        const isThisSub = activeSubId === s.subspace_id;
        const isThisPair = activePr && activePr[0] === lineData.pair[0] && activePr[1] === lineData.pair[1];

        let opacity = 1.0;
        if (activePr) {
          opacity = isThisPair ? 1.0 : 0.04;
        } else if (activeSubId !== null) {
          opacity = isThisSub ? 0.95 : 0.04;
        }

        const lp = lineData.pair[0];
        const rp = lineData.pair[1];

        const isLHighlighted = activePr && lp === activePr[0] && rp === activePr[1];
        const isRHighlighted = activePr && lp === activePr[0] && rp === activePr[1];

        if (!leftPoints.has(lp) || isLHighlighted) {
          leftPoints.set(lp, {
            x: xScale(lineData.left.x),
            y: yScale(lineData.left.y),
            opacity: opacity,
            isHighlighted: isLHighlighted
          });
        }
        if (!rightPoints.has(rp) || isRHighlighted) {
          rightPoints.set(rp, {
            x: xScale(lineData.right.x),
            y: yScale(lineData.right.y),
            opacity: opacity,
            isHighlighted: isRHighlighted
          });
        }
      });

      leftPoints.forEach((pt) => {
        subG.append('circle')
          .attr('cx', pt.x).attr('cy', pt.y)
          .attr('r', pt.isHighlighted ? 7.5 : 4.4)
          .attr('fill', '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', pt.isHighlighted ? 2.5 : 1.5)
          .attr('opacity', pt.isHighlighted ? 1.0 : pt.opacity)
          .style('pointer-events', 'none');
      });

      rightPoints.forEach((pt) => {
        subG.append('circle')
          .attr('cx', pt.x).attr('cy', pt.y)
          .attr('r', pt.isHighlighted ? 7.5 : 4.4)
          .attr('fill', '#ef4444')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', pt.isHighlighted ? 2.5 : 1.5)
          .attr('opacity', pt.isHighlighted ? 1.0 : pt.opacity)
          .style('pointer-events', 'none');
      });
    });

    // ---- X-Axis at the bottom ----
    const xAxis = d3.axisBottom(xScale)
      .ticks(7)
      .tickFormat(d => d.toFixed(1));

    const xAxisG = g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0, ${innerH})`)
      .call(xAxis);

    xAxisG.select('.domain')
      .attr('stroke', 'rgba(255, 255, 255, 0.3)')
      .attr('stroke-width', 1);

    xAxisG.selectAll('.tick line')
      .attr('stroke', 'rgba(255, 255, 255, 0.2)');

    xAxisG.selectAll('.tick text')
      .attr('fill', 'var(--text-muted)')
      .attr('font-size', '9px')
      .attr('font-family', "'JetBrains Mono', monospace");

    svg.append('text')
      .attr('x', margin.left + innerW / 2)
      .attr('y', height - 6)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--text-muted)')
      .attr('font-size', '8px')
      .attr('font-family', "'Inter', sans-serif")
      .text('Distance from Center (Symmetric Coordinates)');

    // ---- Title ----
    svg.append('text')
      .attr('x', margin.left + innerW / 2).attr('y', 18)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--text-primary)')
      .attr('font-size', 11).attr('font-weight', 700)
      .attr('font-family', "'Inter', sans-serif")
      .text(`Subspace Links: ${c1Name} (Left/Blue) vs ${c2Name} (Right/Red)`);

    svg.append('text')
      .attr('x', margin.left + innerW / 2).attr('y', 30)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--text-muted)')
      .attr('font-size', 8)
      .attr('font-family', "'Inter', sans-serif")
      .text('Click axes to select subspace · Click connection lines to select point pair');

  }, [
    data,
    clusterNames,
    selectedSubspaceId,
    hoveredSubspaceId,
    selectedPair,
    hoveredPair,
    onHoverSubspace,
    onSelectSubspace,
    onHoverPair,
    onSelectPair,
    isExpanded,
    subspaces,
    activeSubId,
  ]);

  if (!data?.subspaces?.length) {
    return (
      <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        No parallel line data for this cluster pair.
      </div>
    );
  }

  return (
    <div className="parallel-vis-wrapper" style={{ display: 'flex', gap: 16, alignItems: 'flex-start', width: '100%', maxWidth: isFullscreen ? '100%' : (isExpanded ? 966 : 776), margin: '0 auto' }}>
      
      {/* SVG Container with Zoom Toolbar */}
      <div className="parallel-vis-container" style={{ position: 'relative', flex: '1 1 auto', maxWidth: isExpanded ? 750 : 560 }}>
        {/* Floating Zoom and Expand Toolbar */}
        <div className="iem-floating-toolbar">
          <button
            className="iem-toolbar-btn"
            onClick={handleZoomIn}
            title="Zoom In (+)"
            aria-label="Zoom In"
          >
            ➕
          </button>
          <button
            className="iem-toolbar-btn"
            onClick={handleZoomOut}
            title="Zoom Out (-)"
            aria-label="Zoom Out"
          >
            ➖
          </button>
          <button
            className="iem-toolbar-btn"
            onClick={handleZoomReset}
            title="Reset Zoom & Pan"
            aria-label="Reset Zoom"
          >
            ⟲
          </button>

          {onToggleFullscreen && (
            <>
              <div className="iem-toolbar-divider" />
              <button
                className="iem-toolbar-btn"
                onClick={onToggleFullscreen}
                title="Toggle Fullscreen"
                aria-label="Toggle Fullscreen"
              >
                ⛶
              </button>
            </>
          )}
        </div>

        <svg
          ref={svgRef}
          style={{
            background: 'var(--bg-card)',
            borderRadius: 8,
            border: '1px solid var(--border)',
            display: 'block',
            width: '100%',
            maxWidth: isFullscreen ? '100%' : (isExpanded ? 750 : 560),
            height: isFullscreen ? 1100 : (isExpanded ? 750 : 560),
            maxHeight: isFullscreen ? 'calc(90vh - 120px)' : 'none',
            margin: '0 auto',
          }}
        />
        <div
          ref={tooltipRef}
          style={{
            position: 'fixed',
            display: 'none',
            pointerEvents: 'none',
            background: 'rgba(10, 10, 15, 0.92)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '8px 12px',
            color: 'var(--text-primary)',
            fontSize: '0.8rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            zIndex: 9999,
            maxWidth: 260,
          }}
        />
      </div>

      {/* HTML React-Based Subspace Legend Sidebar (always outside SVG, doesn't interfere with zoom) */}
      {!isFullscreen && (
        <div
        className="parallel-legend-box"
        style={{
          width: 200,
          flexShrink: 0,
          padding: '16px 12px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxHeight: isExpanded ? 750 : 560,
          overflowY: 'auto',
          alignSelf: 'stretch',
        }}
      >
        <div 
          style={{ 
            fontSize: '0.82rem', 
            fontWeight: 700, 
            color: 'var(--text-primary)', 
            borderBottom: '1px solid var(--border)', 
            paddingBottom: 8, 
            textTransform: 'uppercase', 
            letterSpacing: '0.04em' 
          }}
        >
          Subspaces
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {subspaces.map((s) => {
            const isSubActive = activeSubId === s.subspace_id;
            const legendOpacity = activeSubId !== null ? (isSubActive ? 1.0 : 0.15) : 1.0;
            const isSelected = selectedSubspaceId === s.subspace_id;
            
            return (
              <div
                key={s.subspace_id}
                onMouseEnter={() => onHoverSubspace?.(s.subspace_id)}
                onMouseLeave={() => onHoverSubspace?.(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPair?.(null);
                  onSelectSubspace?.(isSelected ? null : s.subspace_id);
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
      )}

    </div>
  );
}
