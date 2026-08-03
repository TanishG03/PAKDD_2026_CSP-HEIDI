import { useRef, useEffect, useState, useCallback } from 'react';
import * as d3 from 'd3';

/**
 * IEMRenderer — D3.js SVG-based Interpretable Expression Matrix.
 *
 * Renders the full pixel-level sorted matrix where pixels form the concentric
 * spiral/diagonal patterns, separated by white cluster boundary divider lines.
 */
export default function IEMRenderer({
  blocks,
  clusterIds,
  exprColorMap,
  legend,
  zoomPixels,
  clusterBounds,
  featureNames,
  highlightedExpr,
  onHighlight,
  nSamples,
  clusterNames,
  isExpanded = false,
  isFullscreen = false,
  onToggleExpand,
  onToggleFullscreen,
  highlightedPairs,
}) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const zoomBehaviorRef = useRef(null);
  const [zoomedBlock, setZoomedBlock] = useState(null); // {row_cluster, col_cluster}
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Shared highlight helper functions (instantaneous D3 transitions)
  const highlightExpression = (expr) => {
    if (!expr) return;
    d3.selectAll('.iem-pixel, .zoom-pixel')
      .style('opacity', (d) => (d.expr === expr ? 1.0 : 0.05));
    d3.selectAll('.legend-btn')
      .style('opacity', function () {
        return d3.select(this).attr('data-expr') === expr ? 1.0 : 0.25;
      })
      .style('border-color', function () {
        return d3.select(this).attr('data-expr') === expr ? 'white' : 'transparent';
      });
  };

  const clearExpressionHighlight = () => {
    d3.selectAll('.iem-pixel')
      .style('opacity', (d) => {
        if (highlightedExpr && d.expr !== highlightedExpr) return 0.08;
        return 0.9;
      });
    d3.selectAll('.zoom-pixel')
      .style('opacity', (d) => {
        if (highlightedExpr && d.expr !== highlightedExpr) return 0.08;
        return 0.85;
      });
    d3.selectAll('.legend-btn')
      .style('opacity', 1.0)
      .style('border-color', null);
  };

  const highlightCluster = (cid) => {
    d3.selectAll('.block-group')
      .style('opacity', 0.1);
    d3.selectAll(`.block-row-${cid}, .block-col-${cid}`)
      .style('opacity', 1.0);
    d3.selectAll(`.row-label-${cid}, .col-label-${cid}`)
      .style('fill', '#ffffff')
      .style('font-weight', 'bold');
  };

  const clearClusterHighlight = () => {
    d3.selectAll('.block-group')
      .style('opacity', 1.0);
    d3.selectAll('.row-label, .col-label')
      .style('fill', 'hsl(220, 10%, 65%)')
      .style('font-weight', 600);
  };

  // Responsive sizing
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({ width, height: width }); // square
      }
    });
    if (svgRef.current?.parentElement) {
      observer.observe(svgRef.current.parentElement);
    }
    return () => observer.disconnect();
  }, []);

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

  // Reset zoom transforms when dataset, layout, or active block selection changes
  useEffect(() => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  }, [zoomedBlock, blocks, zoomPixels, isExpanded, isFullscreen]);

  // Programmatic zoom control handlers
  const handleZoomIn = (e) => {
    e.stopPropagation();
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = (e) => {
    e.stopPropagation();
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.scaleBy, 1 / 1.3);
    }
  };

  const handleZoomReset = (e) => {
    e.stopPropagation();
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(200)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  // ============================================================
  // OVERVIEW: Full Pixel-Level Matrix with Divider Lines
  // ============================================================
  const renderOverview = useCallback(() => {
    if (!svgRef.current || !zoomPixels || !nSamples || dimensions.width < 50) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 36, right: 12, bottom: 12, left: 44 };
    const size = Math.min(dimensions.width, isFullscreen ? 1100 : (isExpanded ? 750 : 560));
    const innerSize = size - margin.left - margin.right;
    const cellSize = innerSize / nSamples;

    svg.attr('width', size).attr('height', size);

    if (zoomBehaviorRef.current) {
      svg.call(zoomBehaviorRef.current);
      svg.on('dblclick.zoom', null); // disable double-click zoom
    }

    const zoomG = svg.append('g').attr('class', 'zoom-container');

    const g = zoomG
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);


    // 1. Flatten all pixels from zoomPixels (grouped by block key "rc_cc")
    const allPixels = [];
    Object.entries(zoomPixels).forEach(([key, pixels]) => {
      allPixels.push(...pixels);
    });

    if (allPixels.length === 0) return;

    // Build O(1) expression lookup grid for mousemove checks
    const exprGrid = Array(nSamples).fill(null).map(() => Array(nSamples).fill(null));
    allPixels.forEach(p => {
      if (p.r < nSamples && p.c < nSamples) {
        exprGrid[p.r][p.c] = p.expr;
      }
    });

    // Build active pairs set for fast lookup
    const activePairsSet = new Set();
    if (highlightedPairs && highlightedPairs.length > 0) {
      highlightedPairs.forEach(([p, q]) => {
        activePairsSet.add(`${p},${q}`);
        activePairsSet.add(`${q},${p}`);
      });
    }

    // 2. Render all sorted pixels
    g.selectAll('.iem-pixel')
      .data(allPixels)
      .join('rect')
      .attr('class', 'iem-pixel')
      .attr('x', (d) => d.c * cellSize)
      .attr('y', (d) => d.r * cellSize)
      .attr('width', Math.max(0.5, cellSize + 0.1)) // prevent gaps due to rounding
      .attr('height', Math.max(0.5, cellSize + 0.1))
      .attr('fill', (d) => d.color)
      .attr('opacity', (d) => {
        if (highlightedPairs && highlightedPairs.length > 0) {
          const isRelevant = activePairsSet.has(`${d.r},${d.c}`);
          if (!isRelevant) return 0.04; // Very dull for unrelated elements
        }
        if (highlightedExpr && d.expr !== highlightedExpr) return 0.08;
        return 0.95; // Bright for highlighted/selected elements
      });

    // 3. Draw Cluster Boundary Divider Lines
    clusterIds.forEach((cid) => {
      const bounds = clusterBounds[cid];
      if (!bounds) return;
      const boundaryPixel = (bounds.end + 1) * cellSize;
      if (boundaryPixel < innerSize - 0.1) {
        // Vertical Divider
        g.append('line')
          .attr('x1', boundaryPixel)
          .attr('y1', 0)
          .attr('x2', boundaryPixel)
          .attr('y2', innerSize)
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2)
          .attr('opacity', 0.9);

        // Horizontal Divider
        g.append('line')
          .attr('x1', 0)
          .attr('y1', boundaryPixel)
          .attr('x2', innerSize)
          .attr('y2', boundaryPixel)
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2)
          .attr('opacity', 0.9);
      }
    });

    // Outer boundary rect
    g.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', innerSize)
      .attr('height', innerSize)
      .attr('fill', 'none')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .attr('opacity', 0.9);

    clusterIds.forEach((cid) => {
      const bounds = clusterBounds[cid];
      if (!bounds) return;
      const startPixel = bounds.start * cellSize;
      const endPixel = (bounds.end + 1) * cellSize;
      const centerPixel = (startPixel + endPixel) / 2;
      const labelText = clusterNames?.[cid] || `C${cid}`;

      // Column Labels
      g.append('text')
        .attr('class', `col-label col-label-${cid}`)
        .attr('x', centerPixel)
        .attr('y', -10)
        .attr('text-anchor', 'middle')
        .attr('fill', 'hsl(220, 10%, 65%)')
        .attr('font-size', 11)
        .attr('font-family', "'JetBrains Mono', monospace")
        .attr('font-weight', 600)
        .style('cursor', 'pointer')
        .text(labelText)
        .on('mouseenter', () => highlightCluster(cid))
        .on('mouseleave', () => clearClusterHighlight());

      // Row Labels
      g.append('text')
        .attr('class', `row-label row-label-${cid}`)
        .attr('x', -10)
        .attr('y', centerPixel)
        .attr('text-anchor', 'end')
        .attr('dominant-baseline', 'middle')
        .attr('fill', 'hsl(220, 10%, 65%)')
        .attr('font-size', 11)
        .attr('font-family', "'JetBrains Mono', monospace")
        .attr('font-weight', 600)
        .style('cursor', 'pointer')
        .text(labelText)
        .on('mouseenter', () => highlightCluster(cid))
        .on('mouseleave', () => clearClusterHighlight());
    });

    // 5. Transparent Block Overlays for Hover/Click Interaction
    const tooltip = d3.select(tooltipRef.current);

    blocks.forEach((block) => {
      const { row_cluster, col_cluster, dominant_expr, dominant_color, total_cells, expression_breakdown, is_diagonal } = block;
      const rowBounds = clusterBounds[row_cluster];
      const colBounds = clusterBounds[col_cluster];
      if (!rowBounds || !colBounds) return;

      const bx = colBounds.start * cellSize;
      const by = rowBounds.start * cellSize;
      const bw = (colBounds.end - colBounds.start + 1) * cellSize;
      const bh = (rowBounds.end - rowBounds.start + 1) * cellSize;

      const blockG = g.append('g')
        .attr('class', `block-group block-row-${row_cluster} block-col-${col_cluster}`);

      const hitBox = blockG.append('rect')
        .attr('x', bx)
        .attr('y', by)
        .attr('width', bw)
        .attr('height', bh)
        .attr('fill', 'rgba(0,0,0,0)')
        .attr('stroke', 'none')
        .attr('cursor', 'pointer');

      hitBox
        .on('mouseenter', function () {
          d3.select(this)
            .attr('stroke', 'rgba(255,255,255,0.45)')
            .attr('stroke-width', 2);

          // Dim other blocks
          g.selectAll('.block-group')
            .style('opacity', 0.15);
          d3.select(this.parentNode)
            .style('opacity', 1.0);

          // Highlight row/col labels for this block
          g.selectAll(`.row-label-${row_cluster}, .col-label-${col_cluster}`)
            .style('fill', '#ffffff')
            .style('font-weight', 'bold');
        })
        .on('mousemove', function (event) {
          const [mx, my] = d3.pointer(event, g.node());
          const colIdx = Math.floor(mx / cellSize);
          const rowIdx = Math.floor(my / cellSize);
          const hoveredExpr = exprGrid[rowIdx]?.[colIdx];
          
          if (hoveredExpr) {
            highlightExpression(hoveredExpr);
          } else {
            clearExpressionHighlight();
          }

          if (!dominant_expr) return;
          const entries = Object.entries(expression_breakdown || {})
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
          const breakdownHTML = entries
            .map(
              ([expr, count]) =>
                `<span style="color:${exprColorMap[expr] || '#aaa'}">${expr}</span>: ${count}`
            )
            .join('<br/>');

          const rowLabel = clusterNames?.[row_cluster] || `C${row_cluster}`;
          const colLabel = clusterNames?.[col_cluster] || `C${col_cluster}`;

          const currentExpr = hoveredExpr || dominant_expr;
          const currentColor = exprColorMap[currentExpr] || dominant_color;

          tooltip
            .style('display', 'block')
            .style('left', event.pageX + 14 + 'px')
            .style('top', event.pageY - 10 + 'px').html(`
              <div style="font-family:'JetBrains Mono',monospace;color:${currentColor};font-size:0.95rem;font-weight:600;margin-bottom:6px">
                ${currentExpr}
              </div>
              <div style="font-size:0.78rem;color:hsl(220,10%,55%);margin-bottom:4px">
                ${is_diagonal ? '🔷 Diagonal — identity anchor' : '🌉 Off-diagonal — semantic bridge'}
              </div>
              <div style="font-size:0.78rem;color:hsl(220,10%,55%);margin-bottom:6px">
                ${rowLabel} × ${colLabel} · ${total_cells} pairs
              </div>
              <div style="font-size:0.75rem;line-height:1.5">${breakdownHTML}</div>
              <div style="font-size:0.68rem;color:hsl(220,8%,36%);margin-top:8px;border-top:1px solid hsl(220,15%,22%);padding-top:6px">
                Click to highlight · Double-click to zoom
              </div>
            `);
        })
        .on('mouseleave', function () {
          d3.select(this).attr('stroke', 'none');
          
          // Clear labels and block dimming
          g.selectAll('.row-label, .col-label')
            .style('fill', 'hsl(220, 10%, 65%)')
            .style('font-weight', 600);

          g.selectAll('.block-group')
            .style('opacity', 1.0);

          clearExpressionHighlight();
          tooltip.style('display', 'none');
        })
        .on('click', (event) => {
          event.stopPropagation();
          if (!dominant_expr) return;
          onHighlight?.(
            highlightedExpr === dominant_expr ? null : dominant_expr
          );
        })
        .on('dblclick', (event) => {
          event.stopPropagation();
          if (total_cells > 0) {
            setZoomedBlock({
              row_cluster,
              col_cluster,
            });
          }
        });
    });

    // Click background to clear highlight
    svg.on('click', () => {
      if (highlightedExpr) onHighlight?.(null);
    });

    // Listen to legend buttons hover globally
    d3.selectAll('.legend-btn')
      .on('mouseenter', function () {
        const expr = d3.select(this).attr('data-expr');
        highlightExpression(expr);
      })
      .on('mouseleave', function () {
        clearExpressionHighlight();
      });

  }, [
    blocks,
    clusterIds,
    exprColorMap,
    dimensions,
    highlightedExpr,
    onHighlight,
    zoomPixels,
    clusterBounds,
    nSamples,
    clusterNames,
    highlightedPairs,
  ]);

  // ============================================================
  // ZOOM: Pixel-level block detail
  // ============================================================
  const renderZoom = useCallback(() => {
    if (!svgRef.current || !zoomedBlock || !zoomPixels) return;

    const key = `${zoomedBlock.row_cluster}_${zoomedBlock.col_cluster}`;
    const pixels = zoomPixels[key] || [];

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const size = Math.min(dimensions.width, isFullscreen ? 1100 : (isExpanded ? 750 : 560));
    const margin = { top: 48, right: 12, bottom: 12, left: 12 };
    const inner = size - margin.left - margin.right;

    svg.attr('width', size).attr('height', size);

    if (zoomBehaviorRef.current) {
      svg.call(zoomBehaviorRef.current);
      svg.on('dblclick.zoom', null); // disable double-click zoom
    }

    // Back button
    const backG = svg.append('g')
      .attr('cursor', 'pointer')
      .on('click', () => setZoomedBlock(null));

    backG.append('rect')
      .attr('x', 8).attr('y', 8)
      .attr('width', 80).attr('height', 28)
      .attr('rx', 6)
      .attr('fill', 'hsl(220, 18%, 14%)')
      .attr('stroke', 'hsl(220, 15%, 25%)')
      .attr('stroke-width', 1);

    backG.append('text')
      .attr('x', 48).attr('y', 26)
      .attr('text-anchor', 'middle')
      .attr('fill', 'hsl(220, 80%, 62%)')
      .attr('font-size', 11)
      .attr('font-weight', 600)
      .attr('font-family', "'Inter', sans-serif")
      .text('← Back');

    const rowLabel = clusterNames?.[zoomedBlock.row_cluster] || `C${zoomedBlock.row_cluster}`;
    const colLabel = clusterNames?.[zoomedBlock.col_cluster] || `C${zoomedBlock.col_cluster}`;

    // Title
    svg.append('text')
      .attr('x', size / 2).attr('y', 30)
      .attr('text-anchor', 'middle')
      .attr('fill', 'hsl(220, 15%, 85%)')
      .attr('font-size', 13)
      .attr('font-weight', 700)
      .attr('font-family', "'Inter', sans-serif")
      .text(
        `Block Detail: ${rowLabel} × ${colLabel}`
      );

    if (pixels.length === 0) {
      svg.append('text')
        .attr('x', size / 2).attr('y', size / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', 'hsl(220, 10%, 40%)')
        .attr('font-size', 14)
        .text('No data in this block');
      return;
    }

    // Compute pixel grid bounds
    const rows = [...new Set(pixels.map((p) => p.r))].sort((a, b) => a - b);
    const cols = [...new Set(pixels.map((p) => p.c))].sort((a, b) => a - b);
    const nRows = rows.length;
    const nCols = cols.length;

    const rowMap = new Map(rows.map((r, i) => [r, i]));
    const colMap = new Map(cols.map((c, i) => [c, i]));

    const pixelSize = Math.max(
      1,
      Math.min(inner / Math.max(nRows, nCols), 8)
    );
    const gridW = nCols * pixelSize;
    const gridH = nRows * pixelSize;
    const offsetX = margin.left + (inner - gridW) / 2;
    const offsetY = margin.top + (inner - gridH) / 2;

    const zoomContainerG = svg.append('g').attr('class', 'zoom-container');

    const zoomGInner = zoomContainerG
      .append('g')
      .attr('transform', `translate(${offsetX},${offsetY})`);

    // Render pixels
    zoomGInner
      .selectAll('.zoom-pixel')
      .data(pixels)
      .join('rect')
      .attr('class', 'zoom-pixel')
      .attr('x', (d) => colMap.get(d.c) * pixelSize)
      .attr('y', (d) => rowMap.get(d.r) * pixelSize)
      .attr('width', pixelSize)
      .attr('height', pixelSize)
      .attr('fill', (d) => {
        if (highlightedExpr && d.expr !== highlightedExpr) return '#111';
        return d.color;
      })
      .attr('opacity', (d) => {
        if (highlightedExpr && d.expr !== highlightedExpr) return 0.08;
        return 0.85;
      })
      .attr('stroke', 'rgba(0,0,0,0.3)')
      .attr('stroke-width', pixelSize > 3 ? 0.5 : 0)
      .style('cursor', 'pointer')
      .on('mouseenter', function (event, d) {
        highlightExpression(d.expr);
      })
      .on('mouseleave', function () {
        clearExpressionHighlight();
      });

    // Expression summary below the grid
    const exprCounts = {};
    pixels.forEach((p) => {
      exprCounts[p.expr] = (exprCounts[p.expr] || 0) + 1;
    });
    const sortedExprs = Object.entries(exprCounts).sort((a, b) => b[1] - a[1]);

    const summaryY = offsetY + gridH + 20;
    sortedExprs.slice(0, 8).forEach(([expr, count], i) => {
      const xPos = margin.left + 8;
      const yPos = summaryY + i * 18;

      svg
        .append('rect')
        .attr('x', xPos)
        .attr('y', yPos - 8)
        .attr('width', 10)
        .attr('height', 10)
        .attr('rx', 2)
        .attr('fill', exprColorMap[expr] || '#555');

      svg
        .append('text')
        .attr('x', xPos + 16)
        .attr('y', yPos)
        .attr('fill', 'hsl(220, 10%, 65%)')
        .attr('font-size', 10)
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(`${expr}: ${count} pairs`);
    });
  }, [zoomedBlock, zoomPixels, dimensions, highlightedExpr, exprColorMap, clusterNames]);

  // Render on state changes
  useEffect(() => {
    if (zoomedBlock) {
      renderZoom();
    } else {
      renderOverview();
    }
  }, [renderOverview, renderZoom, zoomedBlock]);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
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
          width: '100%',
          maxWidth: isFullscreen ? '100%' : (isExpanded ? 750 : 560),
          maxHeight: isFullscreen ? 'calc(90vh - 120px)' : 'none',
          display: 'block',
          margin: '0 auto',
        }}
      />
      {/* Tooltip portal */}
      <div
        ref={tooltipRef}
        style={{
          display: 'none',
          position: 'fixed',
          zIndex: 1000,
          background: 'hsl(220, 18%, 11%)',
          border: '1px solid hsl(220, 80%, 62%)',
          borderRadius: 10,
          padding: '10px 14px',
          pointerEvents: 'none',
          maxWidth: 300,
          boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
        }}
      />
    </div>
  );
}
