import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { scoreAnswer } from '../utils/studyConfig';

/**
 * TaskPrompt — shows a task question, collects answer, measures TTI.
 * Props: task, condition, dataset, onSubmit(result)
 */
export default function TaskPrompt({ task, condition, dataset, onSubmit, taskIndex, totalTasks }) {
  const [features, setFeatures] = useState([]);
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [radioValue, setRadioValue] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const timerRef = useRef(null);

  // Load feature names from metadata
  useEffect(() => {
    axios.get(`/metadata?dataset=${dataset}`)
      .then(r => setFeatures(r.data.features || []))
      .catch(() => setFeatures([]));
  }, [dataset]);

  // Live timer
  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed(Date.now() - startTime), 500);
    return () => clearInterval(timerRef.current);
  }, [startTime]);

  const formatTime = (ms) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`;
  };

  const toggleFeature = (f) => {
    setSelectedFeatures(prev =>
      prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]
    );
  };

  const canSubmit = () => {
    if (confidence === null) return false;
    if (task.answerType === 'multi-feature') return selectedFeatures.length > 0;
    if (task.answerType === 'radio') return radioValue !== null;
    return false;
  };

  const handleSubmit = () => {
    clearInterval(timerRef.current);
    const tti_ms = Date.now() - startTime;
    const answer = task.answerType === 'multi-feature' ? selectedFeatures : radioValue;
    const score = scoreAnswer(task.id, dataset, answer, task.answerType);

    setSubmitted(true);
    setTimeout(() => {
      onSubmit({
        task_id: task.id,
        task_label: task.label,
        condition,
        dataset,
        answer,
        score,
        confidence,
        tti_ms,
      });
    }, 800);
  };

  if (submitted) return (
    <div className="card animate-fadeInScale" style={{ textAlign: 'center', padding: '40px 28px' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>✓</div>
      <h3 style={{ color: 'var(--success)' }}>Response recorded</h3>
      <p style={{ marginTop: 8, fontSize: '0.85rem' }}>Time taken: <strong>{formatTime(elapsed)}</strong></p>
    </div>
  );

  return (
    <div className="card flex-col gap-4 animate-fadeIn">
      {/* Task header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span style={{ fontSize: '1.3rem' }}>{task.icon}</span>
          <div>
            <h4>{task.label}</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Task {taskIndex + 1} of {totalTasks}
            </p>
          </div>
        </div>
        <div className={`timer-display ${elapsed > 0 ? 'running' : ''}`} id={`timer-task-${task.id}`}>
          {formatTime(elapsed)}
        </div>
      </div>

      {/* Question */}
      <div className="callout" style={{ borderColor: 'var(--accent)' }}>
        <p style={{ color: 'var(--text-primary)', lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: typeof task.prompt === 'function'
            ? task.prompt(dataset, task.cluster ?? 0)
            : task.prompt }} />
      </div>

      {/* Hint */}
      {task.hint && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          💡 {task.hint}
        </p>
      )}

      {/* ---- Answer UI ---- */}
      {task.answerType === 'multi-feature' && (
        <div>
          <h4 style={{ marginBottom: 10 }}>Select all that apply:</h4>
          {features.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading features…</p>
          ) : (
            <div className="feature-chips">
              {features.map(f => (
                <button
                  key={f}
                  id={`feature-${f.replace(/\s+/g, '_')}`}
                  className={`feature-chip${selectedFeatures.includes(f) ? ' selected' : ''}`}
                  onClick={() => toggleFeature(f)}
                >
                  {selectedFeatures.includes(f) ? '✓ ' : ''}{f}
                </button>
              ))}
            </div>
          )}
          {selectedFeatures.length > 0 && (
            <p style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Selected: {selectedFeatures.join(', ')}
            </p>
          )}
        </div>
      )}

      {task.answerType === 'radio' && (
        <div>
          <h4 style={{ marginBottom: 10 }}>Choose one:</h4>
          <div className="radio-group">
            {task.options.map(opt => (
              <label
                key={opt.value}
                id={`option-${opt.value}`}
                className={`radio-row${radioValue === opt.value ? ' selected' : ''}`}
                onClick={() => setRadioValue(opt.value)}
              >
                <input type="radio" name={`task-${task.id}`} value={opt.value}
                  checked={radioValue === opt.value} onChange={() => {}} />
                <span style={{ fontSize: '0.9rem' }}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ---- Confidence ---- */}
      <div>
        <h4 style={{ marginBottom: 10 }}>How confident are you in your answer?</h4>
        <div className="flex items-center gap-3">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', minWidth: 60 }}>Not sure</span>
          <div className="likert-row">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} id={`confidence-${n}`}
                className={`likert-btn${confidence === n ? ' selected' : ''}`}
                onClick={() => setConfidence(n)}>
                {n}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', minWidth: 60 }}>Very sure</span>
        </div>
      </div>

      {/* Submit */}
      <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
        <button id={`submit-task-${task.id}`}
          className="btn btn-primary"
          disabled={!canSubmit()}
          onClick={handleSubmit}>
          Submit Answer →
        </button>
      </div>
    </div>
  );
}
