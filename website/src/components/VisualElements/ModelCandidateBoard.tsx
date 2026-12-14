import type { ReactNode } from 'react';

import { LabeledModalityFlow } from './ModalityFlow.tsx';
import ToolMark from './ToolMark';
import {
  MODEL_CARDS,
  type ModelCardData,
  type ModelId,
} from './modelCardData.ts';
import { formatRate } from './modelProfileModel.ts';
import { speedValue } from './modelProfileMarks';
import styles from './ModelCandidateBoard.module.css';

/** The one route the open-weights link opens: the self-hosting calculator,
 * where a reader prices the same job on hardware they run. */
const SELF_HOST_HREF = '/developer-tools/open-weight-model-fit';

type Candidate = {
  // Preserve the fragment IDs of the headings this board replaced.
  id: string;
  name: string;
  logo: string;
  intro: ReactNode;
  card: ModelCardData;
  openWeights?: boolean;
  /** The maker's own pricing page; absent when the maker publishes none here. */
  pricing?: string;
  quote: string;
  source: string;
  sourceLabel: string;
};

/** Resolve at declaration time, so a candidate can never render without its
 * published figures: a missing card stops the page instead of printing blanks. */
function cardOf(id: ModelId): ModelCardData {
  const card = MODEL_CARDS.find((entry) => entry.id === id);
  if (!card) throw new Error(`ModelCandidateBoard: no card data for "${id}"`);
  return card;
}

const CANDIDATES: Candidate[] = [
  {
    id: 'claude-fable-52-ceiling',
    card: cardOf('fable52'),
    name: 'Claude Fable 5.2',
    logo: '/img/model-logos/anthropic.svg',
    intro:
      'Anthropic presents Fable 5.2 as the model for the most ambitious, open-ended technical work, one step above Opus 5.5, and recommends starting most coding and knowledge work on Opus.',
    quote:
      'Fable and Mythos are best for the most ambitious, open-ended technical work.',
    source: 'https://www.anthropic.com/claude-fable-and-mythos-5-2',
    sourceLabel: 'Anthropic',
  },
  {
    id: 'gpt-63-astra-explanation-and-science',
    card: cardOf('gpt63astra'),
    name: 'GPT-6.3 Astra',
    logo: '/img/model-logos/openai.svg',
    intro:
      'OpenAI presents Astra as a model for demanding work across science, coding, and communication.',
    quote:
      'Our new flagship model for your hardest work. It’s smarter, faster, and a better collaborator.',
    source: 'https://openai.com/index/introducing-gpt-6-3-astra/',
    sourceLabel: 'OpenAI',
  },
  {
    id: 'deepseek-v41-flash-coding-at-volume',
    card: cardOf('deepseek41'),
    openWeights: true,
    name: 'DeepSeek V4.1 Flash',
    logo: '/img/model-logos/deepseek.svg',
    intro:
      'DeepSeek presents V4.1 Flash as a model for reasoning and agentic work, including coding and terminal tasks.',
    quote:
      'delivering substantial improvements across reasoning, coding, agentic tasks',
    pricing: 'https://api-docs.deepseek.com/quick_start/pricing',
    source: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017',
    sourceLabel: 'DeepSeek',
  },
  {
    id: 'mercury-3-fast-interaction',
    card: cardOf('mercury3'),
    name: 'Mercury 3',
    logo: '/img/model-logos/inception.svg',
    intro:
      'Inception presents Mercury 3 as a model for coding and reasoning, with a diffusion architecture that generates tokens in parallel.',
    quote:
      'Mercury 3 is the flagship model in a widening portfolio of products that enable real-time AI.',
    source: 'https://www.inceptionlabs.ai/blog/introducing-mercury-3',
    sourceLabel: 'Inception',
  },
];

/** The published rates as one phrase: every rate is list price per million
 * tokens, so the key names the unit once and the values stay comparable. */
function priceLabel(card: ModelCardData) {
  return `${formatRate(card.price.input)} in · ${formatRate(card.price.output)} out`;
}

// Neutral styling keeps maker claims from implying a ranking or assignment.
export default function ModelCandidateBoard() {
  return (
    <ul className={styles.board}>
      {CANDIDATES.map((candidate) => (
        <li key={candidate.id} className={styles.card}>
          <p className={styles.nameRow}>
            <ToolMark src={candidate.logo} />
            <span id={candidate.id} className={styles.name}>
              {candidate.name}
            </span>
            <span className={styles.links}>
              <a href={candidate.source}>{candidate.sourceLabel} ↗</a>
              {candidate.openWeights ? (
                <a href={SELF_HOST_HREF}>Open weights ↗</a>
              ) : null}
            </span>
          </p>
          <p className={styles.intro}>{candidate.intro}</p>
          <blockquote className={styles.quote} cite={candidate.source}>
            <p>“{candidate.quote}”</p>
          </blockquote>
          <div className={styles.modality}>
            <LabeledModalityFlow profile={candidate.card.modality} />
          </div>
          <dl className={styles.facts} aria-label="Published price and speed">
            <dt>Price · USD/MTok</dt>
            <dd>
              {candidate.pricing ? (
                <a href={candidate.pricing}>{priceLabel(candidate.card)}</a>
              ) : (
                priceLabel(candidate.card)
              )}
            </dd>
            <dt>Speed · tok/s</dt>
            <dd>
              {candidate.card.speed ? (
                speedValue(candidate.card.speed)
              ) : (
                <span className={styles.absent}>not published</span>
              )}
            </dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}
