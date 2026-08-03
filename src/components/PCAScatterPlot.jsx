import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

const CLUSTER_COLORS = [
  '#3b82f6', // blue
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
];

export default function PCAScatterPlot({ pcaPoints, clusterNames }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (!pcaPoints || pcaPoints.length === 0) return;

    const width = 500;
    const height = 350;
    const margin = { top: 20, right: 120, bottom: 40, left: 40 };

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg.attr('width', width).attr('height', height);

    const xExtent = d3.extent(pcaPoints, (d) => d.x);
    const yExtent = d3.extent(pcaPoints, (d) => d.y);

    // Add padding to extents
    const xPadding = (xExtent[1] - xExtent[0]) * 0.08 || 1.0;
    const yPadding = (yExtent[1] - yExtent[0]) * 0.08 || 1.0;

    const xScale = d3
      .scaleLinear()
      .domain([xExtent[0] - xPadding, xExtent[1] + xPadding])
      .range([margin.left, width - margin.right]);

    const yScale = d3
      .scaleLinear()
      .domain([yExtent[0] - yPadding, yExtent[1] + yPadding])
      .range([height - margin.bottom, margin.top]);

    const g = svg.append('g');

    // Gridlines
    g.append('g')
      .attr('class', 'grid')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).tickSize(-height + margin.top + margin.bottom).tickFormat(''))
      .attr('stroke-opacity', 0.1)
      .attr('stroke', 'var(--border)');

    g.append('g')
      .attr('class', 'grid')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).tickSize(-width + margin.left + margin.right).tickFormat(''))
      .attr('stroke-opacity', 0.1)
      .attr('stroke', 'var(--border)');

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).ticks(5))
      .attr('font-size', 9)
      .attr('font-family', 'var(--font-mono)')
      .call((g) => g.select('.domain').attr('stroke', 'var(--border)'))
      .call((g) => g.selectAll('.tick line').attr('stroke', 'var(--border)'))
      .call((g) => g.selectAll('.tick text').attr('fill', 'var(--text-secondary)'));

    g.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(5))
      .attr('font-size', 9)
      .attr('font-family', 'var(--font-mono)')
      .call((g) => g.select('.domain').attr('stroke', 'var(--border)'))
      .call((g) => g.selectAll('.tick line').attr('stroke', 'var(--border)'))
      .call((g) => g.selectAll('.tick text').attr('fill', 'var(--text-secondary)'));

    const tooltip = d3.select(tooltipRef.current);

    // Plot Points
    g.selectAll('.dot')
      .data(pcaPoints)
      .join('circle')
      .attr('class', 'dot')
      .attr('cx', (d) => xScale(d.x))
      .attr('cy', (d) => yScale(d.y))
      .attr('r', 4.5)
      .attr('fill', (d) => CLUSTER_COLORS[d.label % CLUSTER_COLORS.length])
      .attr('stroke', '#111115')
      .attr('stroke-width', 1)
      .attr('opacity', 0.85)
      .attr('cursor', 'pointer')
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .transition()
          .duration(100)
          .attr('r', 7)
          .attr('opacity', 1.0)
          .attr('stroke', '#fff');

        const clusterName = clusterNames?.[d.label] || `Cluster ${d.label}`;

        tooltip
          .style('display', 'block')
          .html(`
            <div style="font-weight:600;color:${CLUSTER_COLORS[d.label % CLUSTER_COLORS.length]}">${clusterName}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:2px">
              PC1: ${d.x.toFixed(2)}<br/>
              PC2: ${d.y.toFixed(2)}
            </div>
          `);
      })
      .on('mousemove', function (event) {
        tooltip
          .style('left', event.pageX + 12 + 'px')
          .style('top', event.pageY - 10 + 'px');
      })
      .on('mouseleave', function () {
        d3.select(this)
          .transition()
          .duration(100)
          .attr('r', 4.5)
          .attr('opacity', 0.85)
          .attr('stroke', '#111115');

        tooltip.style('display', 'none');
      });

    // Legend
    const uniqueLabels = Array.from(new Set(pcaPoints.map((p) => p.label))).sort((a, b) => a - b);
    const legendG = svg
      .append('g')
      .attr('transform', `translate(${width - margin.right + 15}, ${margin.top})`);

    uniqueLabels.forEach((label, idx) => {
      const clusterName = clusterNames?.[label] || `Cluster ${label}`;
      const color = CLUSTER_COLORS[label % CLUSTER_COLORS.length];

      const itemG = legendG.append('g').attr('transform', `translate(0, ${idx * 20})`);

      itemG
        .append('circle')
        .attr('r', 5)
        .attr('fill', color)
        .attr('stroke', '#111115');

      itemG
        .append('text')
        .attr('x', 12)
        .attr('y', 4)
        .attr('fill', 'var(--text-secondary)')
        .attr('font-size', 10)
        .attr('font-family', 'var(--font-sans)')
        .text(clusterName.length > 15 ? clusterName.substring(0, 13) + '...' : clusterName);
    });
  }, [pcaPoints, clusterNames]);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <svg ref={svgRef} style={{ background: 'var(--bg-card)', borderRadius: 8, border: '1px solid var(--border)' }} />
      <div
        ref={tooltipRef}
        style={{
          position: 'absolute',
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
        }}
      />
    </div>
  );
}
