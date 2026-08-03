import { useState } from 'react';
import { QUESTIONNAIRE_ITEMS } from '../utils/studyConfig';
import { logQuestionnaire } from '../utils/studyLogger';

const TOOLS = ['CSP-HEIDI IEM', 'PCA Biplot', 't-SNE Scatter'];

export default function Questionnaire({ session, onComplete }) {
  const [answers, setAnswers] = useState({});
  const [ranking, setRanking] = useState([...TOOLS]);
  const [comments, setComments] = useState('');
  const [dragIdx, setDragIdx] = useState(null);

  const setAnswer = (id, val) => setAnswers(prev => ({ ...prev, [id]: val }));

  const canSubmit = QUESTIONNAIRE_ITEMS.every(q => answers[q.id] != null);

  const handleDragStart = (i) => setDragIdx(i);
  const handleDragOver = (e, i) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === i) return;
    const newRank = [...ranking];
    const [item] = newRank.splice(dragIdx, 1);
    newRank.splice(i, 0, item);
    setRanking(newRank);
    setDragIdx(i);
  };
  const handleDragEnd = () => setDragIdx(null);

  const handleSubmit = () => {
    logQuestionnaire(session, answers, ranking, comments);
    onComplete({ answers, ranking, comments });
  };

  return (
    <div className="flex-col gap-6 animate-fadeIn" style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', padding: '24px 0 8px' }}>
        <div className="badge badge-success" style={{ marginBottom: 14 }}>Tasks Complete!</div>
        <h1 style={{ fontSize: '2rem' }}>Post-Study Survey</h1>
        <p style={{ marginTop: 8 }}>This should take about 3 minutes. Please answer based on your experience during the tasks.</p>
      </div>

      {/* ---- Likert questions ---- */}
      <div className="card flex-col gap-6">
        <h2>Experience Ratings</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: -12 }}>
          1 = Strongly disagree → 5 = Strongly agree
        </p>

        {QUESTIONNAIRE_ITEMS.map((q, qi) => (
          <div key={q.id} style={{ paddingBottom: qi < QUESTIONNAIRE_ITEMS.length - 1 ? 20 : 0,
            borderBottom: qi < QUESTIONNAIRE_ITEMS.length - 1 ? '1px solid var(--border)' : 'none' }}>
            <p style={{ color: 'var(--text-primary)', marginBottom: 12, fontSize: '0.95rem', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                {q.id}.{' '}
              </strong>
              {q.text}
            </p>
            <div className="flex items-center gap-4">
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', minWidth: 100 }}>Strongly disagree</span>
              <div className="likert-row">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n}
                    id={`q${q.id}-option-${n}`}
                    className={`likert-btn${answers[q.id] === n ? ' selected' : ''}`}
                    onClick={() => setAnswer(q.id, n)}>
                    {n}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', minWidth: 100 }}>Strongly agree</span>
            </div>
          </div>
        ))}
      </div>

      {/* ---- Tool ranking ---- */}
      <div className="card">
        <h2 style={{ marginBottom: 8 }}>Tool Preference Ranking</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 20 }}>
          Drag to rank the three visualization tools from <strong>most useful</strong> (top) to <strong>least useful</strong> (bottom) for identifying cluster-driving features.
        </p>
        <ul className="rank-list" id="tool-ranking-list">
          {ranking.map((tool, i) => (
            <li key={tool}
              className={`rank-item${dragIdx === i ? ' dragging' : ''}`}
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={e => handleDragOver(e, i)}
              onDragEnd={handleDragEnd}
              id={`rank-item-${i}`}
            >
              <div className="rank-badge">{i + 1}</div>
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{tool}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>⠿ drag</span>
            </li>
          ))}
        </ul>
      </div>

      {/* ---- Open comments ---- */}
      <div className="card">
        <h2 style={{ marginBottom: 12 }}>Open Feedback <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 400 }}>(optional)</span></h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 12 }}>
          Any thoughts on the visualizations, the tasks, or the study design? What would make CSP-HEIDI more useful?
        </p>
        <textarea
          id="open-comments"
          className="textarea"
          placeholder="Your thoughts here…"
          value={comments}
          onChange={e => setComments(e.target.value)}
          rows={4}
        />
      </div>

      {/* Submit */}
      <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 40 }}>
        <button id="submit-questionnaire-btn"
          className="btn btn-primary btn-lg"
          disabled={!canSubmit}
          onClick={handleSubmit}>
          Submit & View Results →
        </button>
      </div>
    </div>
  );
}
