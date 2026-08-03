import { completeSession, exportJSON, exportCSV, submitToBackend } from '../utils/studyLogger';
import { QUESTIONNAIRE_ITEMS } from '../utils/studyConfig';
import { useState } from 'react';

export default function Results({ session }) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Ensure session is marked complete
  if (!session.completed) completeSession(session);

  // ---- Compute summary stats ----
  const taskResults = session.task_results || [];

  // Group by condition
  const byCondition = {};
  taskResults.forEach(r => {
    if (!byCondition[r.condition]) byCondition[r.condition] = [];
    byCondition[r.condition].push(r);
  });

  const avgTTI = (results) =>
    results.length ? Math.round(results.reduce((a, r) => a + r.tti_ms, 0) / results.length / 1000) : '—';

  const avgScore = (results) => {
    const scored = results.filter(r => r.score != null);
    return scored.length
      ? (scored.reduce((a, r) => a + r.score, 0) / scored.length * 100).toFixed(0) + '%'
      : '—';
  };

  const avgConf = (results) =>
    results.length
      ? (results.reduce((a, r) => a + r.confidence, 0) / results.length).toFixed(1)
      : '—';

  const CONDITIONS = ['IEM', 'PCA', 'tSNE'];

  const handleSubmitToBackend = async () => {
    setSubmitting(true);
    const ok = await submitToBackend(session);
    setSubmitted(ok);
    setSubmitting(false);
  };

  const q = session.questionnaire;

  return (
    <div className="flex-col gap-6 animate-fadeIn" style={{ maxWidth: 800, margin: '0 auto', padding: '32px 0 60px' }}>
      {/* Hero */}
      <div className="success-burst">
        <div className="success-icon">🎉</div>
        <h1 style={{ textAlign: 'center' }}>Study Complete!</h1>
        <p style={{ textAlign: 'center', maxWidth: 480 }}>
          Thank you for participating. Below is a summary of your responses. You can download your
          data for your own records.
        </p>
        <div className="flex gap-3">
          <button id="export-json-btn" className="btn btn-primary" onClick={() => exportJSON(session)}>
            ⬇ Download JSON
          </button>
          <button id="export-csv-btn" className="btn btn-secondary" onClick={() => exportCSV(session)}>
            ⬇ Download CSV
          </button>
        </div>
        <div>
          <button
            id="submit-backend-btn"
            className={`btn ${submitted ? 'btn-success' : 'btn-ghost'}`}
            onClick={handleSubmitToBackend}
            disabled={submitting || submitted}>
            {submitted ? '✓ Submitted to server' : submitting ? 'Submitting…' : '📤 Submit to researcher'}
          </button>
          {submitted && (
            <p style={{ fontSize: '0.8rem', color: 'var(--success)', textAlign: 'center', marginTop: 6 }}>
              Your responses have been recorded. Thank you!
            </p>
          )}
        </div>
      </div>

      {/* Participant info */}
      <div className="card-sm flex justify-between items-center" style={{ fontSize: '0.85rem' }}>
        <div><strong>Participant ID:</strong> <code>{session.participant_id}</code></div>
        <div><strong>Duration:</strong> {session.duration_mins} min</div>
        <div><strong>Tasks completed:</strong> {taskResults.length}</div>
      </div>

      {/* ---- Performance summary table ---- */}
      <div className="card">
        <h2 style={{ marginBottom: 16 }}>Performance by Condition</h2>
        <table className="results-table">
          <thead>
            <tr>
              <th>Condition</th>
              <th>Avg. Time-to-Insight</th>
              <th>Avg. Accuracy</th>
              <th>Avg. Confidence</th>
              <th>Tasks</th>
            </tr>
          </thead>
          <tbody>
            {CONDITIONS.map(cond => {
              const results = byCondition[cond] || [];
              return (
                <tr key={cond}>
                  <td>
                    <span className={`condition-chip condition-${cond.toLowerCase()}`}>{cond}</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{avgTTI(results)}s</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{avgScore(results)}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{avgConf(results)} / 5</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{results.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p style={{ marginTop: 12, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Accuracy is computed as Jaccard similarity (feature overlap) for feature-selection tasks,
          and exact match for classification tasks.
        </p>
      </div>

      {/* ---- Task-level detail ---- */}
      <div className="card">
        <h2 style={{ marginBottom: 16 }}>Task Details</h2>
        <table className="results-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Task</th>
              <th>Condition</th>
              <th>Dataset</th>
              <th>TTI</th>
              <th>Accuracy</th>
              <th>Conf.</th>
            </tr>
          </thead>
          <tbody>
            {taskResults.map((r, i) => (
              <tr key={i}>
                <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{i + 1}</td>
                <td><strong>{r.task_id}</strong> <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{r.task_label}</span></td>
                <td><span className={`condition-chip condition-${r.condition?.toLowerCase()}`}>{r.condition}</span></td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{r.dataset}</td>
                <td style={{ fontFamily: 'var(--font-mono)' }}>{Math.round(r.tti_ms / 1000)}s</td>
                <td style={{ fontFamily: 'var(--font-mono)', color: r.score != null ? (r.score > 0.5 ? 'var(--success)' : 'var(--warning)') : 'var(--text-muted)' }}>
                  {r.score != null ? `${(r.score * 100).toFixed(0)}%` : '—'}
                </td>
                <td style={{ fontFamily: 'var(--font-mono)' }}>{r.confidence}/5</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---- Questionnaire summary ---- */}
      {q && (
        <div className="card">
          <h2 style={{ marginBottom: 16 }}>Your Survey Responses</h2>
          <div className="flex-col gap-3">
            {QUESTIONNAIRE_ITEMS.map(item => (
              <div key={item.id} className="flex justify-between items-start gap-4" style={{ paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <p style={{ fontSize: '0.88rem', flex: 1, lineHeight: 1.5 }}>{item.text}</p>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  {[1,2,3,4,5].map(n => (
                    <div key={n} style={{
                      width: 28, height: 28, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: q.answers[item.id] === n ? 'var(--accent)' : 'var(--bg-panel)',
                      border: `1px solid ${q.answers[item.id] === n ? 'var(--accent)' : 'var(--border)'}`,
                      fontSize: '0.78rem', fontWeight: 600, color: q.answers[item.id] === n ? 'white' : 'var(--text-muted)',
                    }}>{n}</div>
                  ))}
                </div>
              </div>
            ))}
            <div>
              <h4 style={{ marginBottom: 8 }}>Tool Preference Ranking</h4>
              <div className="flex gap-3">
                {(q.ranking || []).map((tool, i) => (
                  <div key={tool} className="card-sm flex items-center gap-2" style={{ flex: 1 }}>
                    <div className="rank-badge" style={{ width: 24, height: 24, fontSize: '0.75rem' }}>{i + 1}</div>
                    <span style={{ fontSize: '0.85rem' }}>{tool}</span>
                  </div>
                ))}
              </div>
            </div>
            {q.comments && (
              <div>
                <h4 style={{ marginBottom: 8 }}>Open Feedback</h4>
                <div className="callout">
                  <p style={{ fontSize: '0.88rem', fontStyle: 'italic' }}>"{q.comments}"</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Thank you footer */}
      <div style={{ textAlign: 'center', padding: '16px 0 32px' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          This study was conducted as part of a thesis on information visualization at IIIT Hyderabad.
          <br />If you have questions, contact: <code>tanish.gupta@research.iiit.ac.in</code>
        </p>
      </div>
    </div>
  );
}
