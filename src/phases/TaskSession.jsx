import { useState } from 'react';
import IEMViewer from '../components/IEMViewer';
import StaticVizViewer from '../components/StaticVizViewer';
import TaskPrompt from '../components/TaskPrompt';
import { buildTaskSequence, getConditionOrder, TASKS } from '../utils/studyConfig';
import { logTaskResult } from '../utils/studyLogger';

const CONDITION_META = {
  IEM:  { label: 'IEM (Interactive)',  chipClass: 'condition-iem', icon: '⬡', desc: 'CSP-HEIDI Interpretable Expression Matrix' },
  PCA:  { label: 'PCA Biplot',         chipClass: 'condition-pca', icon: '📊', desc: 'Principal Component Analysis — 2D projection' },
  tSNE: { label: 't-SNE Scatter',      chipClass: 'condition-tsne', icon: '🔵', desc: 't-SNE dimensionality reduction — 2D scatter plot' },
};

export default function TaskSession({ session, participantNumber, onComplete }) {
  const conditionOrder = getConditionOrder(participantNumber);
  const sequence = buildTaskSequence(conditionOrder); // [{condition, dataset, tasks}]

  // Flat list of all tasks
  const flatTasks = sequence.flatMap(block =>
    block.tasks.map(t => ({ ...t, condition: block.condition, dataset: block.dataset }))
  );
  const total = flatTasks.length;

  const [globalIndex, setGlobalIndex] = useState(0);
  const [blockIntro, setBlockIntro] = useState(true); // show condition intro before each block
  const [transitionMsg, setTransitionMsg] = useState(null);

  const currentTask = flatTasks[globalIndex];
  const currentBlock = sequence[Math.floor(globalIndex / TASKS.length)];
  const taskIndexInBlock = globalIndex % TASKS.length;
  const isFirstInBlock = taskIndexInBlock === 0;

  const handleTaskSubmit = (result) => {
    logTaskResult(session, result);
    const nextIdx = globalIndex + 1;
    if (nextIdx >= total) {
      onComplete();
      return;
    }
    const nextTask = flatTasks[nextIdx];
    const isNewBlock = nextIdx % TASKS.length === 0;
    if (isNewBlock) {
      setTransitionMsg({
        doneCondition: currentBlock.condition,
        nextCondition: sequence[Math.floor(nextIdx / TASKS.length)].condition,
        nextDataset: sequence[Math.floor(nextIdx / TASKS.length)].dataset,
      });
    }
    setGlobalIndex(nextIdx);
  };

  const meta = CONDITION_META[currentBlock?.condition] || CONDITION_META.IEM;

  // ---- Block transition screen ----
  if (transitionMsg) {
    const nextMeta = CONDITION_META[transitionMsg.nextCondition];
    return (
      <div className="flex-col gap-6 animate-fadeIn" style={{ maxWidth: 600, margin: '40px auto', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem' }}>✓</div>
        <h2>Section complete!</h2>
        <p>You have finished all tasks for <strong>{CONDITION_META[transitionMsg.doneCondition].label}</strong>.</p>
        <div className="card" style={{ textAlign: 'left' }}>
          <h4 style={{ marginBottom: 12 }}>Next up</h4>
          <div className="flex items-center gap-3">
            <span style={{ fontSize: '2rem' }}>{nextMeta.icon}</span>
            <div>
              <span className={`condition-chip ${nextMeta.chipClass}`}>{nextMeta.label}</span>
              <p style={{ marginTop: 6, fontSize: '0.88rem' }}>{nextMeta.desc}</p>
              <p style={{ marginTop: 4, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Dataset: <strong>{transitionMsg.nextDataset}</strong>
              </p>
            </div>
          </div>
        </div>
        <button id="continue-next-block"
          className="btn btn-primary btn-lg"
          onClick={() => setTransitionMsg(null)}>
          Continue →
        </button>
      </div>
    );
  }

  return (
    <div className="flex-col gap-4 animate-fadeIn">
      {/* ---- Session header ---- */}
      <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
        <div className="flex items-center gap-3">
          <span style={{ fontSize: '1.4rem' }}>{meta.icon}</span>
          <div>
            <span className={`condition-chip ${meta.chipClass}`}>{meta.label}</span>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Dataset: <strong style={{ color: 'var(--text-secondary)' }}>{currentBlock.dataset}</strong>
            </p>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Overall progress</div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
            {globalIndex + 1} / {total}
          </div>
        </div>
      </div>

      {/* Overall progress bar */}
      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${(globalIndex / total) * 100}%` }} />
      </div>

      {/* ---- Main task split ---- */}
      <div className="task-split">
        {/* Left: Visualization */}
        <div>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <h3 style={{ fontSize: '1rem' }}>Visualization</h3>
            {currentBlock.condition === 'IEM' && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Hover · Click · Double-click
              </span>
            )}
          </div>
          {currentBlock.condition === 'IEM' ? (
            <IEMViewer dataset={currentBlock.dataset} />
          ) : (
            <StaticVizViewer condition={currentBlock.condition} dataset={currentBlock.dataset} />
          )}
        </div>

        {/* Right: Task panel */}
        <div>
          <h3 style={{ fontSize: '1rem', marginBottom: 12 }}>Your Task</h3>
          <TaskPrompt
            key={`${globalIndex}`}
            task={currentTask}
            condition={currentBlock.condition}
            dataset={currentBlock.dataset}
            taskIndex={taskIndexInBlock}
            totalTasks={TASKS.length}
            onSubmit={handleTaskSubmit}
          />

          {/* Block mini-progress pills */}
          <div style={{ marginTop: 16 }}>
            <div className="step-pills">
              {TASKS.map((_, i) => (
                <div key={i}
                  className={`step-pill${i < taskIndexInBlock ? ' done' : i === taskIndexInBlock ? ' active' : ''}`} />
              ))}
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
              Task {taskIndexInBlock + 1} of {TASKS.length} in this section
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
