/**
 * studyLogger.js — Central session logging module
 * Records all events with timestamps, exports to JSON/CSV
 */

const SESSION_KEY = 'csp_heidi_study_session';

// ---- Initialize a new session ----
export function initSession(demographics) {
  const session = {
    participant_id: generateId(),
    start_time: new Date().toISOString(),
    demographics,
    events: [],
    task_results: [],
    questionnaire: null,
    completed: false,
  };
  saveSession(session);
  return session;
}

// ---- Log a generic event ----
export function logEvent(session, eventType, data = {}) {
  const event = {
    type: eventType,
    timestamp: new Date().toISOString(),
    epoch_ms: Date.now(),
    ...data,
  };
  session.events.push(event);
  saveSession(session);
  return event;
}

// ---- Log a completed task ----
export function logTaskResult(session, result) {
  session.task_results.push({
    ...result,
    logged_at: new Date().toISOString(),
  });
  saveSession(session);
}

// ---- Log questionnaire answers ----
export function logQuestionnaire(session, answers, ranking, comments) {
  session.questionnaire = { answers, ranking, comments, completed_at: new Date().toISOString() };
  saveSession(session);
}

// ---- Mark session complete ----
export function completeSession(session) {
  session.completed = true;
  session.end_time = new Date().toISOString();
  session.duration_mins = (
    (new Date(session.end_time) - new Date(session.start_time)) / 60000
  ).toFixed(1);
  saveSession(session);
}

// ---- Load session from storage ----
export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

// ---- Save session to localStorage ----
function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

// ---- Clear session ----
export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ---- Export session as JSON blob ----
export function exportJSON(session) {
  const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `csp_heidi_study_${session.participant_id}_${formatDate()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Export task results as CSV ----
export function exportCSV(session) {
  const header = ['participant_id','demographics_ml_bg','demographics_field',
    'condition','dataset','task_id','task_label','answer','score','confidence','tti_ms'];
  const rows = session.task_results.map(r => [
    session.participant_id,
    session.demographics?.ml_background || '',
    session.demographics?.field || '',
    r.condition, r.dataset, r.task_id, r.task_label,
    JSON.stringify(r.answer), r.score ?? '', r.confidence, r.tti_ms,
  ]);
  const csv = [header, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `csp_heidi_results_${session.participant_id}_${formatDate()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Submit to backend (optional) ----
export async function submitToBackend(session) {
  try {
    const res = await fetch('/submit_study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ---- Helpers ----
function generateId() {
  return 'P_' + Math.random().toString(36).substr(2, 9).toUpperCase();
}

function formatDate() {
  return new Date().toISOString().slice(0,10);
}

// ---- Aggregate multiple sessions (admin view) ----
export function loadAllSessions() {
  const keys = Object.keys(localStorage).filter(k => k.startsWith('csp_heidi_'));
  return keys.map(k => {
    try { return JSON.parse(localStorage.getItem(k)); }
    catch { return null; }
  }).filter(Boolean);
}
