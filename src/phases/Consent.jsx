import { useState } from 'react';

/**
 * Consent — IRB consent form + demographics collection
 */
export default function Consent({ onComplete }) {
  const [agreed, setAgreed] = useState(false);
  const [ageRange, setAgeRange] = useState('');
  const [mlBackground, setMlBackground] = useState('');
  const [field, setField] = useState('');
  const [vizExp, setVizExp] = useState('');

  const canProceed = agreed && ageRange && mlBackground && field && vizExp;

  return (
    <div className="flex-col gap-6 animate-fadeIn">
      {/* Title */}
      <div style={{ textAlign: 'center', padding: '32px 0 16px' }}>
        <div className="badge badge-accent" style={{ marginBottom: 16, fontSize: '0.72rem' }}>
          CSP-HEIDI User Study
        </div>
        <h1 style={{ marginBottom: 12 }}>
          Evaluating Interpretable<br />
          <span style={{ color: 'var(--accent)' }}>Expression Matrices</span>
        </h1>
        <p style={{ maxWidth: 560, margin: '0 auto', fontSize: '1rem' }}>
          A comparative study of visualization tools for high-dimensional cluster analysis.
          Estimated time: <strong>15–20 minutes</strong>.
        </p>
      </div>

      {/* Study info card */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, padding: 24 }}>
        {[
          { icon: '🎯', title: 'Purpose', text: 'Compare 3 visualization tools for understanding cluster structure in high-dimensional data.' },
          { icon: '📋', title: 'What you will do', text: 'Answer 5 questions about 3 different visualizations of real datasets. No prior expertise required.' },
          { icon: '🔒', title: 'Your data', text: 'All responses are anonymized. You can download your own data at the end.' },
        ].map(item => (
          <div key={item.title} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>{item.icon}</div>
            <h3 style={{ fontSize: '0.9rem', marginBottom: 6 }}>{item.title}</h3>
            <p style={{ fontSize: '0.82rem' }}>{item.text}</p>
          </div>
        ))}
      </div>

      {/* Consent text */}
      <div className="card">
        <h2 style={{ marginBottom: 16 }}>Informed Consent</h2>
        <div className="flex-col gap-3" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <p>You are being invited to participate in a research study conducted by Tanish Gupta, IIIT Hyderabad, as part of an M.Tech thesis on information visualization for high-dimensional data analysis.</p>
          <p><strong>Participation is entirely voluntary.</strong> You may stop at any time by closing this browser tab.</p>
          <p>The study does not collect personally identifying information. Your responses will be stored locally in your browser and optionally submitted to a secure research server.</p>
          <p>There is no risk of harm from participation. The study involves viewing data visualizations and answering interpretation questions.</p>
          <p>Results will be used solely for academic research. Aggregated, anonymized findings may be published in the thesis and related academic papers.</p>
        </div>
        <label className="checkbox-row" style={{ marginTop: 20 }}>
          <input type="checkbox" id="consent-checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
            I have read the above information and voluntarily consent to participate in this study.
          </span>
        </label>
      </div>

      {/* Demographics */}
      <div className="card">
        <h2 style={{ marginBottom: 20 }}>About You</h2>
        <div className="flex-col gap-4">
          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, fontSize: '0.9rem' }}>
              Age range
            </label>
            <select id="age-range" className="select" value={ageRange} onChange={e => setAgeRange(e.target.value)}>
              <option value="">Select…</option>
              <option>18–24</option><option>25–34</option><option>35–44</option><option>45+</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, fontSize: '0.9rem' }}>
              Machine learning / data science background
            </label>
            <select id="ml-background" className="select" value={mlBackground} onChange={e => setMlBackground(e.target.value)}>
              <option value="">Select…</option>
              <option value="none">None — I have no ML background</option>
              <option value="beginner">Beginner — I know basic concepts (classification, clustering)</option>
              <option value="intermediate">Intermediate — I use ML tools regularly</option>
              <option value="expert">Expert — I research or develop ML systems</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, fontSize: '0.9rem' }}>
              Field / domain
            </label>
            <select id="field-select" className="select" value={field} onChange={e => setField(e.target.value)}>
              <option value="">Select…</option>
              <option>Computer Science / Engineering</option>
              <option>Data Science / Statistics</option>
              <option>Biology / Bioinformatics</option>
              <option>Business / Social Science</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, fontSize: '0.9rem' }}>
              Experience with data visualization tools
            </label>
            <select id="viz-experience" className="select" value={vizExp} onChange={e => setVizExp(e.target.value)}>
              <option value="">Select…</option>
              <option value="never">I rarely use data visualization</option>
              <option value="occasional">I occasionally use charts / plots</option>
              <option value="regular">I regularly use visualization tools (e.g., Tableau, matplotlib)</option>
              <option value="advanced">I create custom visualizations / information visualization research</option>
            </select>
          </div>
        </div>
      </div>

      {/* Proceed button */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 40 }}>
        <button id="begin-study-btn"
          className="btn btn-primary btn-lg"
          disabled={!canProceed}
          onClick={() => onComplete({ age_range: ageRange, ml_background: mlBackground, field, viz_exp: vizExp })}>
          Begin Study →
        </button>
      </div>
    </div>
  );
}
