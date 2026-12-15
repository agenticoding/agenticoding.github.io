import { createHash } from 'node:crypto';
import {
  getChapterGroup,
  getSectionNumber,
  standaloneChapters,
  toolboxEntries,
} from '../../chapters.ts';

/** Visual family a card renders in. Membership comes from chapters.ts alone. */
export type CardVariant =
  | 'intro'
  | 'chapter'
  | 'exercise'
  | 'toolbox'
  | 'reference'
  | 'default';

export interface CardProps {
  variant: CardVariant;
  /** Eyebrow text: group, "TOOLBOX", "INTRODUCTION", etc. Empty for default. */
  label: string;
  chapterNumber?: number;
  title: string;
  description?: string;
  /** Screen-reader description for the image; also feeds the content hash. */
  alt: string;
}

export interface DocCardSource {
  id: string;
  title: string;
  description?: string;
}

export const DEFAULT_CARD_PROPS: CardProps = {
  variant: 'default',
  label: '',
  title: 'Agentic Coding',
  description: 'A structured methodology for agentic development',
  alt: 'Agentic Coding — A structured methodology for agentic development',
};

export function resolveCardVariant(id: string): CardVariant {
  if (standaloneChapters.beforeGroups.some((entry) => entry.id === id))
    return 'intro';
  if (toolboxEntries.some((entry) => entry.id === id)) return 'toolbox';
  if (standaloneChapters.afterGroups.some((entry) => entry.id === id))
    return 'reference';
  const group = getChapterGroup(id);
  if (!group) return 'default';
  return group.label === 'Exercises' ? 'exercise' : 'chapter';
}

function variantLabel(id: string, variant: CardVariant): string {
  if (variant === 'toolbox') return 'Toolbox';
  if (variant === 'reference') return 'Reference';
  if (variant === 'intro') return 'Introduction';
  return getChapterGroup(id)?.label ?? '';
}

function cardAlt(
  variant: CardVariant,
  label: string,
  chapterNumber: number | undefined,
  title: string
): string {
  if (variant === 'intro') return `Agentic Coding — ${title}`;
  if (chapterNumber !== undefined)
    return `Chapter ${chapterNumber}${
      variant === 'exercise' ? ' exercise' : ''
    }: ${title} — Agentic Coding`;
  if (label) return `${label}: ${title} — Agentic Coding`;
  return `${title} — Agentic Coding`;
}

export function buildCardProps(doc: DocCardSource): CardProps {
  const variant = resolveCardVariant(doc.id);
  if (variant === 'default') return DEFAULT_CARD_PROPS;
  const label = variantLabel(doc.id, variant);
  const chapterNumber = getSectionNumber(doc.id);
  const description = doc.description?.trim() || undefined;
  return {
    variant,
    label,
    chapterNumber,
    title: doc.title,
    description,
    alt: cardAlt(variant, label, chapterNumber, doc.title),
  };
}

/** Sorted-key JSON so object construction order never changes a hash. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(',')}}`;
}

export function cardHash(inputs: {
  props: CardProps;
  design: unknown;
  fontDigests: readonly string[];
}): string {
  return createHash('sha256')
    .update(stableStringify(inputs))
    .digest('hex')
    .slice(0, 8);
}

export function cardSlug(id: string): string {
  return id.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
}

export function cardFileName(id: string, hash: string): string {
  return `${cardSlug(id)}.${hash}.png`;
}
