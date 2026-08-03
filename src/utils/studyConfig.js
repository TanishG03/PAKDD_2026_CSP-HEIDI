/**
 * studyConfig.js — Ground truth answers, task definitions, Latin Square ordering
 */

// ---- Ground truth answers (from backend IEM outputs) ----
export const GROUND_TRUTH = {
  iris: {
    T1_cluster0: ['Petal Width', 'Petal Length'],
    T1_cluster1: ['Petal Width', 'Petal Length'],
    T2_bridge_01: ['Sepal Length'],
    T2_bridge_02: ['Sepal Width'],
    T3_archetype: 'stratified',
    T4_confusion_12: ['Sepal Length'],
    T5_denser_pair: '01', // cluster 0↔1 has more bridging than 0↔2
  },
  seeds: {
    T1_cluster0: ['A', 'P', 'WK'],
    T2_bridge_01: ['C'],
    T3_archetype: 'stratified',
    T4_confusion_01: ['C', 'A_Coef'],
    T5_denser_pair: '01',
  },
  penguins: {
    T1_cluster0: ['flipper_length_mm', 'culmen_depth_mm'],
    T2_bridge_01: ['flipper_length_mm'],
    T3_archetype: 'monochromatic',
    T4_confusion_12: ['culmen_length_mm'],
    T5_denser_pair: '12',
  },
};

// ---- Task definitions ----
export const TASKS = [
  {
    id: 'T1',
    label: 'Feature Identification',
    icon: '🔍',
    prompt: (dataset, cluster) =>
      `Looking at the visualization, which feature(s) most strongly define the identity of <strong>Cluster ${cluster}</strong>? ` +
      `(Select all that drive intra-cluster cohesion — the "diagonal" in the IEM.)`,
    answerType: 'multi-feature',
    cluster: 0,
    hint: 'Look for features that appear most prominently within a single cluster block.',
  },
  {
    id: 'T2',
    label: 'Bridge Detection',
    icon: '🌉',
    prompt: (dataset) =>
      `Which feature(s) form the primary <strong>semantic bridge</strong> between Cluster 0 and Cluster 1? ` +
      `(These are features causing cross-cluster overlap — off-diagonal blocks in the IEM.)`,
    answerType: 'multi-feature',
    hint: 'Look for expressions that appear in the off-diagonal blocks (cross-cluster regions).',
  },
  {
    id: 'T3',
    label: 'Archetype Classification',
    icon: '🏷️',
    prompt: () =>
      `Based on the visualization, how would you classify this dataset's overall cluster structure?`,
    answerType: 'radio',
    options: [
      { value: 'monochromatic', label: 'Well-separated (Monochromatic) — clusters are clearly distinct, minimal overlap' },
      { value: 'stratified', label: 'Stratified — some features separate clusters, others create bridges between them' },
      { value: 'uniform', label: 'Uniform confusion — no clear separation structure visible' },
    ],
    hint: 'Consider whether the diagonal blocks are solid (one color) or multi-layered, and whether off-diagonals are sparse or dense.',
  },
  {
    id: 'T4',
    label: 'Misclassification Risk',
    icon: '⚠️',
    prompt: () =>
      `Which feature(s) would most likely cause a classifier to <strong>confuse Cluster 1 and Cluster 2</strong>? ` +
      `(These are features dominating the Cluster 1↔2 off-diagonal block.)`,
    answerType: 'multi-feature',
    hint: 'Find the block at the intersection of row "Cluster 1" and column "Cluster 2" (or vice versa). What expression dominates it?',
  },
  {
    id: 'T5',
    label: 'Structural Comparison',
    icon: '⚖️',
    prompt: () =>
      `Which pair of clusters shares <strong>more overlapping feature subspaces</strong>?`,
    answerType: 'radio',
    options: [
      { value: '01', label: 'Cluster 0 and Cluster 1' },
      { value: '12', label: 'Cluster 1 and Cluster 2' },
      { value: '02', label: 'Cluster 0 and Cluster 2' },
      { value: 'equal', label: 'They appear roughly equal' },
    ],
    hint: 'Compare the density and variety of expressions in the off-diagonal blocks for each pair.',
  },
];

// ---- Study conditions ----
export const CONDITIONS = ['IEM', 'PCA', 'tSNE'];

export const DATASETS = ['iris', 'seeds', 'penguins'];

// ---- Latin Square counterbalancing (6 orderings for 3 conditions) ----
// Each participant gets one row, cycling through all 3 conditions
export const LATIN_SQUARE = [
  ['IEM', 'PCA', 'tSNE'],
  ['PCA', 'tSNE', 'IEM'],
  ['tSNE', 'IEM', 'PCA'],
  ['IEM', 'tSNE', 'PCA'],
  ['tSNE', 'PCA', 'IEM'],
  ['PCA', 'IEM', 'tSNE'],
];

// For simplicity: participant_number % 6 selects the row
export function getConditionOrder(participantNumber) {
  return LATIN_SQUARE[participantNumber % 6];
}

// ---- Task ordering per condition (same tasks, different dataset) ----
export function buildTaskSequence(conditionOrder) {
  // Each condition uses a different dataset
  return conditionOrder.map((condition, idx) => ({
    condition,
    dataset: DATASETS[idx],
    tasks: TASKS.map(t => ({ ...t })),
  }));
}

// ---- Answer correctness scoring ----
export function scoreAnswer(taskId, dataset, answerValue, answerType) {
  const gt = GROUND_TRUTH[dataset];
  if (!gt) return null;

  if (answerType === 'multi-feature') {
    const gtKey = taskId === 'T1' ? 'T1_cluster0'
                : taskId === 'T2' ? 'T2_bridge_01'
                : taskId === 'T4' ? 'T4_confusion_01'
                : null;
    if (!gtKey || !gt[gtKey]) return null;
    const gtSet = new Set(gt[gtKey].map(f => f.toLowerCase()));
    const ansSet = new Set(answerValue.map(f => f.toLowerCase()));
    // Partial credit: intersection / union (Jaccard)
    const inter = [...gtSet].filter(x => ansSet.has(x)).length;
    const union = new Set([...gtSet, ...ansSet]).size;
    return union === 0 ? 1 : inter / union;
  }

  if (answerType === 'radio') {
    const gtKey = taskId === 'T3' ? 'T3_archetype' : 'T5_denser_pair';
    return gt[gtKey] === answerValue ? 1 : 0;
  }
  return null;
}

// ---- Questionnaire items ----
export const QUESTIONNAIRE_ITEMS = [
  {
    id: 'Q1',
    text: 'The CSP-HEIDI Interpretable Expression Matrix (IEM) helped me understand which specific features drive cluster membership.',
    scale: 5,
  },
  {
    id: 'Q2',
    text: 'The PCA biplot was easier to use for identifying cluster-driving features than the IEM.',
    scale: 5,
  },
  {
    id: 'Q3',
    text: 'The t-SNE scatter plot was easier to use for identifying cluster-driving features than the IEM.',
    scale: 5,
  },
  {
    id: 'Q4',
    text: 'I could answer questions about specific feature subspaces faster using the IEM.',
    scale: 5,
  },
  {
    id: 'Q5',
    text: 'I would use the CSP-HEIDI IEM to explore my own high-dimensional datasets.',
    scale: 5,
  },
  {
    id: 'Q6',
    text: "The IEM's interactive features (hover labels, expression highlighting) were useful for answering the tasks.",
    scale: 5,
    iemOnly: true,
  },
];
