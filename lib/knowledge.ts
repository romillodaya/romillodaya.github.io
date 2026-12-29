import paths from '../content/knowledge/paths.json';
import linearAlgebra from '../content/knowledge/domains/linear-algebra.json';
import probabilityInformation from '../content/knowledge/domains/probability-information.json';
import analysisPureMath from '../content/knowledge/domains/analysis-pure-math.json';
import causalityBayes from '../content/knowledge/domains/causality-bayes.json';
import algorithmsSearch from '../content/knowledge/domains/algorithms-search.json';
import optimization from '../content/knowledge/domains/optimization.json';
import numericalComputing from '../content/knowledge/domains/numerical-computing.json';
import classicalMl from '../content/knowledge/domains/classical-ml.json';
import learningTheory from '../content/knowledge/domains/learning-theory.json';
import deepLearningCore from '../content/knowledge/domains/deep-learning-core.json';
import architectures from '../content/knowledge/domains/architectures.json';
import generativeModels from '../content/knowledge/domains/generative-models.json';
import representationsWorldModels from '../content/knowledge/domains/representations-world-models.json';
import languageModels from '../content/knowledge/domains/language-models.json';
import postTrainingReasoning from '../content/knowledge/domains/post-training-reasoning.json';
import llmApplications from '../content/knowledge/domains/llm-applications.json';
import reinforcementLearning from '../content/knowledge/domains/reinforcement-learning.json';
import controlRobotics from '../content/knowledge/domains/control-robotics.json';
import dataTypesProblems from '../content/knowledge/domains/data-types-problems.json';
import vision3d from '../content/knowledge/domains/vision-3d.json';
import audioSpeech from '../content/knowledge/domains/audio-speech.json';
import graphsMultimodalRecsys from '../content/knowledge/domains/graphs-multimodal-recsys.json';
import aiForScience from '../content/knowledge/domains/ai-for-science.json';
import hardwareGpu from '../content/knowledge/domains/hardware-gpu.json';
import distributedTraining from '../content/knowledge/domains/distributed-training.json';
import inferenceCompression from '../content/knowledge/domains/inference-compression.json';
import frameworksTools from '../content/knowledge/domains/frameworks-tools.json';
import mlopsSystemDesign from '../content/knowledge/domains/mlops-system-design.json';
import evaluationExperiments from '../content/knowledge/domains/evaluation-experiments.json';
import interpretabilitySafety from '../content/knowledge/domains/interpretability-safety.json';
import researchCraft from '../content/knowledge/domains/research-craft.json';
import financeTrading from '../content/knowledge/domains/finance-trading.json';
import appliedDomains from '../content/knowledge/domains/applied-domains.json';
import historyIdeas from '../content/knowledge/domains/history-ideas.json';
import { assetPath } from './asset-path';
import type { Level, Priority } from './knowledge-labels';

export type Resource = { title: string; url: string; type: string };
export type Topic = {
  id: string;
  title: string;
  kind: string;
  priority: Priority;
  level: Level;
  year?: string;
  added?: string;
  what: string;
  why: string;
  deeper?: string[];
  tryIt: string;
  links: string[];
  resources: Resource[];
};
export type Area = {
  id: string;
  title: string;
  group: string;
  intro: string;
  startWith: string[];
  evolution: { year: string; event: string; why: string; topic?: string }[];
  openQuestions: string[];
  topics: Topic[];
};
export type LearningPath = { id: string; title: string; goal: string; topics: string[] };

// `npm run notes:check` validates these files, so the cast is safe once it passes.
export const areas = [
  linearAlgebra, probabilityInformation, analysisPureMath, causalityBayes,
  algorithmsSearch, optimization, numericalComputing,
  classicalMl, learningTheory, deepLearningCore, architectures,
  generativeModels, representationsWorldModels,
  languageModels, postTrainingReasoning, llmApplications,
  reinforcementLearning, controlRobotics,
  dataTypesProblems, vision3d, audioSpeech, graphsMultimodalRecsys, aiForScience,
  hardwareGpu, distributedTraining, inferenceCompression, frameworksTools, mlopsSystemDesign,
  evaluationExperiments, interpretabilitySafety, researchCraft,
  financeTrading, appliedDomains, historyIdeas,
] as unknown as Area[];

export const learningPaths = paths as LearningPath[];
export const knowledgeRoot = '/notes/knowledge-world/';
export const groups = [...new Set(areas.map(({ group }) => group))];

const topicAreas = new Map(areas.flatMap((area) => area.topics.map((topic) => [topic.id, { topic, area }] as const)));
const incoming = new Map<string, string[]>();
for (const { id, links } of areas.flatMap(({ topics }) => topics)) {
  for (const link of links) incoming.set(link, [...(incoming.get(link) ?? []), id]);
}

/** Each group of areas has the colours of one scene. */
const groupScenes: Record<string, string> = {
  Foundations: 'proof',
  'Algorithms & optimization': 'search',
  Learning: 'cells',
  'Generative models & representations': 'speech',
  'Language models': 'loop',
  'Decisions & control': 'badminton',
  'Data & modalities': 'alerts',
  'Systems & scale': 'road',
  'Trust & research': 'wave',
  'Applied & context': 'world',
};
export const groupScene = (group: string) => groupScenes[group] ?? 'world';

export const areaHref = (id: string) => assetPath(`${knowledgeRoot}${id}/`);

export function findTopic(id: string) {
  const found = topicAreas.get(id);
  if (!found) throw new Error(`Unknown knowledge topic "${id}". Run npm run notes:check.`);
  return { ...found, href: `${areaHref(found.area.id)}#${id}` };
}

/** Topics that link here without being linked back. */
export function linkedFrom({ id, links }: Topic) {
  return (incoming.get(id) ?? []).filter((source) => !links.includes(source));
}

/** How many topic links join each pair of areas, in either direction. */
export function areaConnections() {
  const counts = new Map<string, number>();
  areas.forEach((area, from) => {
    for (const link of area.topics.flatMap(({ links }) => links)) {
      const to = areas.indexOf(findTopic(link).area);
      if (to === from) continue;
      const key = [from, to].sort((a, b) => a - b).join('-');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  });
  return [...counts].map(([key, count]) => {
    const [from, to] = key.split('-').map(Number);
    return { from, to, count };
  });
}

// Field Manual pages that go deeper on an area. The manual is a static site under public/notes/.
export const manualPages: Record<string, { title: string; path: string }[]> = {
  'linear-algebra': [{ title: 'The math you need', path: 'foundations/math' }],
  'probability-information': [{ title: 'The math you need', path: 'foundations/math' }, { title: 'Statistics for comparisons', path: 'evaluation/statistics' }],
  optimization: [{ title: 'Optimization & hyperparameters', path: 'training/optimization' }],
  'classical-ml': [{ title: 'Classical ML', path: 'foundations/classical-ml' }],
  'deep-learning-core': [{ title: 'Deep learning core', path: 'foundations/deep-learning-core' }, { title: 'Recipe & debugging', path: 'training/recipe' }],
  architectures: [{ title: 'Transformers & tokenization', path: 'models/transformers' }],
  'generative-models': [{ title: 'Generative families', path: 'models/generative' }, { title: 'Training diffusion & flow models', path: 'training/diffusion-training' }, { title: 'Training GANs', path: 'training/gan-training' }],
  'language-models': [{ title: 'Scaling laws & data sufficiency', path: 'compute/scaling-laws' }, { title: 'Working with language models', path: 'craft/working-with-llms' }],
  'post-training-reasoning': [{ title: 'RL for language models', path: 'rl/language-models' }, { title: 'Fine-tuning & customizing', path: 'training/fine-tuning' }],
  'llm-applications': [{ title: 'Language-model evaluation', path: 'evaluation/llm' }],
  'reinforcement-learning': [{ title: 'RL foundations', path: 'rl/foundations' }, { title: 'Policy gradients & PPO', path: 'rl/policy-gradients' }, { title: 'RL in practice', path: 'rl/practice' }],
  'data-types-problems': [{ title: 'Approaching a problem', path: 'craft/approach' }, { title: 'Data', path: 'training/data' }],
  'audio-speech': [{ title: 'Audio models', path: 'models/audio' }, { title: 'Text, alignment & conditioning', path: 'models/tts-frontend' }, { title: 'Audio evaluation', path: 'evaluation/audio' }],
  'distributed-training': [{ title: 'Compute budgeting', path: 'compute/budgeting' }, { title: 'Speed, checkpoints, cloud', path: 'compute/efficiency' }],
  'inference-compression': [{ title: 'Inference & serving', path: 'inference/inference' }],
  'frameworks-tools': [{ title: 'PyTorch re-entry', path: 'foundations/pytorch' }, { title: 'Tool stack', path: 'library/tools' }],
  'mlops-system-design': [{ title: 'From model to product', path: 'inference/production' }],
  'evaluation-experiments': [{ title: 'Evaluation principles', path: 'evaluation/principles' }, { title: 'Build the harness', path: 'evaluation/harness' }, { title: 'Experiment design', path: 'craft/experiment-design' }],
  'interpretability-safety': [{ title: 'Understanding a model', path: 'models/interpretability' }],
  'research-craft': [{ title: 'Reading papers', path: 'craft/papers' }, { title: 'Writing & LaTeX', path: 'craft/writing' }, { title: 'Lab readiness & drills', path: 'craft/lab-readiness' }],
};
export const manualHref = (path: string) => assetPath(`/notes/field-manual/${path}.html`);
