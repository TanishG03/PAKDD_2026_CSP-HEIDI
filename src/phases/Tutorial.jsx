import { useState } from 'react';

const STEPS = [
  {
    title: 'What is the IEM?',
    icon: '⬡',
    content: (
      <>
        <p>The <strong>Interpretable Expression Matrix (IEM)</strong> is a grid where each cell represents a <strong>relationship between two clusters</strong> of data points.</p>
        <p style={{ marginTop: 12 }}>Rows and columns both represent clusters. The <strong>diagonal blocks</strong> (top-left to bottom-right) show relationships <em>within</em> each cluster. The <strong>off-diagonal blocks</strong> show relationships <em>between</em> clusters.</p>
      </>
    ),
    annotation: 'The full grid represents all pairwise cluster relationships simultaneously.',
    diagram: 'grid',
  },
  {
    title: 'Colors = Feature Subspaces',
    icon: '🎨',
    content: (
      <>
        <p>Each <strong>color</strong> in the IEM represents a specific <strong>Boolean expression</strong> — a set of features (dimensions) that defines why two points are neighbors in the dataset.</p>
        <p style={{ marginTop: 12 }}>For example, the expression <code>PetalWidth</code> means "these two points are neighbors because they are close in the Petal Width dimension." A compound expression like <code>PetalWidth + SepalLength</code> means both features together explain the proximity.</p>
      </>
    ),
    annotation: 'Same color = same subspace logic driving proximity.',
    diagram: 'colors',
  },
  {
    title: 'Diagonal = Identity Anchors',
    icon: '🔷',
    content: (
      <>
        <p>The <strong>diagonal blocks</strong> tell you which features <em>define a cluster's identity</em>. When a cluster's diagonal block is dominated by one color (one feature), that feature is the main separator keeping this cluster cohesive.</p>
        <p style={{ marginTop: 12 }}>High-discriminability features (high ANOVA F-score) always appear here — they're the features that most reliably separate one cluster from all others.</p>
      </>
    ),
    annotation: 'Diagonal = "What makes this cluster unique?"',
    diagram: 'diagonal',
  },
  {
    title: 'Off-Diagonal = Semantic Bridges',
    icon: '🌉',
    content: (
      <>
        <p>The <strong>off-diagonal blocks</strong> reveal which features create <em>cross-cluster confusion</em>. A dense off-diagonal block means many points from two clusters are neighbors in some shared subspace — a potential misclassification risk.</p>
        <p style={{ marginTop: 12 }}>Low-discriminability features dominate here. They act as <strong>semantic bridges</strong> connecting otherwise distinct clusters through a specific shared dimension.</p>
      </>
    ),
    annotation: 'Off-diagonal = "What causes these two clusters to overlap?"',
    diagram: 'offdiagonal',
  },
  {
    title: 'Interactive Features',
    icon: '🖱️',
    content: (
      <>
        <p>The IEM is fully interactive in this study:</p>
        <ul style={{ marginTop: 12, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li><strong>Hover</strong> over any block → see the exact expression and frequency</li>
          <li><strong>Click</strong> a block (or a legend item) → globally highlight all blocks sharing the same expression</li>
          <li><strong>Double-click</strong> a block → zoom in for more detail and interpretation</li>
          <li>Use the <strong>legend</strong> at the top to filter by expression</li>
        </ul>
        <p style={{ marginTop: 12 }}>Use these interactions freely while answering the study tasks.</p>
      </>
    ),
    annotation: 'You can explore freely — there is no time limit per task.',
    diagram: 'interaction',
  },
  {
    title: 'Block Zooming',
    icon: '🔍',
    content: (
      <>
        <p>When you see a dense or fragmented matrix (many clusters), individual blocks can be hard to read. <strong>Double-click</strong> any block to zoom in and inspect its internal structure.</p>
        <p style={{ marginTop: 12 }}>The zoomed view shows you:</p>
        <ul style={{ marginTop: 8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li>Every <strong>individual cell</strong> (pixel) within that cluster pair</li>
          <li>A breakdown of <strong>all expressions</strong> present (not just the dominant one)</li>
          <li>Whether the block is a <strong>diagonal</strong> (identity) or <strong>off-diagonal</strong> (bridge)</li>
        </ul>
        <p style={{ marginTop: 12 }}>Click the <strong>← Back</strong> button to return to the full matrix overview.</p>
      </>
    ),
    annotation: 'Zooming is essential for datasets with more than 5 clusters.',
    diagram: 'diagonal',
  },
  {
    title: 'Expression Tracking',
    icon: '🌐',
    content: (
      <>
        <p>The most powerful feature: <strong>global expression highlighting</strong>. Click any expression in the legend (or click a block) to light up <em>every block</em> where that expression appears.</p>
        <p style={{ marginTop: 12 }}>This transforms visual clutter into insight:</p>
        <ul style={{ marginTop: 8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li>Track which <strong>cluster pairs</strong> share the same bridging feature</li>
          <li>See if an identity anchor from one cluster also appears as a bridge elsewhere</li>
          <li>Non-matching blocks <strong>dim to near-invisible</strong>, making the pattern clear</li>
        </ul>
        <p style={{ marginTop: 12 }}>Click the expression again (or press <strong>✕ Clear</strong>) to remove the highlight.</p>
      </>
    ),
    annotation: 'This feature is what makes the IEM uniquely powerful for cluster analysis.',
    diagram: 'offdiagonal',
  },
];

const DiagramDemo = ({ type }) => {
  const size = 52;
  const colors = ['hsl(210,75%,55%)', 'hsl(30,85%,55%)', 'hsl(140,60%,48%)', '#222'];

  const matrix = {
    grid: [[0,3,3],[3,1,3],[3,3,2]],
    colors: [[0,1,2],[1,0,3],[2,3,1]],
    diagonal: [[0,3,3],[3,1,3],[3,3,2]],
    offdiagonal: [[3,0,3],[0,3,0],[3,0,3]],
    interaction: [[0,1,3],[1,0,2],[3,2,1]],
  }[type] || [[0,3,3],[3,1,3],[3,3,2]];

  const highlighted = { diagonal: [0,0,1,1,2,2], offdiagonal: [0,1,1,2,2,0] }[type];

  return (
    <div style={{ display: 'inline-grid', gridTemplateColumns: `repeat(3, ${size}px)`, gap: 3, borderRadius: 8, overflow: 'hidden' }}>
      {matrix.map((row, ri) => row.map((colorIdx, ci) => {
        const isHL = type === 'diagonal' ? ri === ci : type === 'offdiagonal' ? ri !== ci : false;
        return (
          <div key={`${ri}-${ci}`} style={{
            width: size, height: size,
            background: colors[colorIdx],
            border: isHL ? '2px solid rgba(255,255,255,0.7)' : '1px solid rgba(255,255,255,0.05)',
            borderRadius: 3,
            boxShadow: isHL ? '0 0 8px rgba(255,255,255,0.3)' : 'none',
            transition: 'all 0.2s',
          }} />
        );
      }))}
    </div>
  );
};

export default function Tutorial({ onComplete }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  return (
    <div className="flex-col gap-6 animate-fadeIn" style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', paddingTop: 24 }}>
        <div className="badge badge-accent" style={{ marginBottom: 14 }}>Tutorial — Step {step + 1} of {STEPS.length}</div>
        <h1 style={{ fontSize: '1.8rem' }}>Understanding the IEM</h1>
        <p style={{ marginTop: 8, maxWidth: 480, margin: '8px auto 0' }}>
          Read through these concepts before the tasks begin. You can refer back to this at any time.
        </p>
      </div>

      {/* Step pills */}
      <div className="step-pills">
        {STEPS.map((_, i) => (
          <div key={i} className={`step-pill${i < step ? ' done' : i === step ? ' active' : ''}`} />
        ))}
      </div>

      {/* Main card */}
      <div className="card animate-fadeInScale" style={{ minHeight: 340 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 32, alignItems: 'start' }}>
          <div>
            <div className="flex items-center gap-3" style={{ marginBottom: 16 }}>
              <span style={{ fontSize: '1.8rem' }}>{current.icon}</span>
              <h2 id={`tutorial-step-${step}`}>{current.title}</h2>
            </div>
            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              {current.content}
            </div>
            <div className="callout" style={{ marginTop: 20 }}>
              <div className="flex items-center gap-2">
                <div className="annotation-dot" style={{ width: 20, height: 20, fontSize: '0.7rem' }}>💡</div>
                <strong style={{ fontSize: '0.88rem' }}>{current.annotation}</strong>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <DiagramDemo type={current.diagram} />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Example IEM (3 clusters)</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <button id="tutorial-prev-btn"
          className="btn btn-secondary"
          disabled={step === 0}
          onClick={() => setStep(s => s - 1)}>
          ← Previous
        </button>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {step + 1} / {STEPS.length}
        </span>
        {step < STEPS.length - 1 ? (
          <button id="tutorial-next-btn" className="btn btn-primary" onClick={() => setStep(s => s + 1)}>
            Next →
          </button>
        ) : (
          <button id="tutorial-begin-tasks-btn" className="btn btn-success" onClick={onComplete}>
            🚀 Begin Tasks
          </button>
        )}
      </div>
    </div>
  );
}
