import type { CardProps, CardVariant } from './cardProps.ts';

/**
 * Social-card visual contract. Raster output cannot read CSS custom properties,
 * so these mirror DESIGN_SYSTEM.md (Social Card + brand palette). The layout
 * tree is hashed into the filename, so any edit here invalidates old cards.
 */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export const CARD_TOKENS = {
  background: '#111111',
  title: '#e8e8e8',
  muted: '#9b9b9b',
  border: '#3d3d3d',
} as const;

/** Semantic accent per card family; color carries the family meaning. */
export const VARIANT_ACCENTS: Record<CardVariant, string> = {
  intro: '#00b2b2',
  chapter: '#00b2b2',
  exercise: '#48b475',
  toolbox: '#53a0ec',
  reference: '#9b9b9b',
  default: '#00b2b2',
};

/** Minimal element shape Satori consumes; typed locally to avoid JSX in Node. */
export interface CardNode {
  type: string;
  props: { style?: Record<string, unknown>; children?: unknown };
}

const el = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown
): CardNode => ({ type, props: { style, children } });

function titleSize(title: string): number {
  if (title.length <= 22) return 88;
  if (title.length <= 36) return 76;
  if (title.length <= 56) return 64;
  if (title.length <= 80) return 54;
  return 44;
}

function topRow(props: CardProps): CardNode {
  const eyebrow = props.label ? props.label.toUpperCase() : 'A FIELD GUIDE';
  const badge =
    props.chapterNumber !== undefined
      ? `${props.variant === 'exercise' ? 'EXERCISE' : 'CHAPTER'} ${String(props.chapterNumber).padStart(2, '0')}`
      : null;
  return el(
    'div',
    {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
    },
    [
      el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          color: CARD_TOKENS.title,
          fontFamily: 'Space Grotesk',
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: -0.5,
        },
        [
          el(
            'div',
            { color: VARIANT_ACCENTS[props.variant], fontSize: 28 },
            '</>'
          ),
          el('div', {}, 'Agentic Coding'),
        ]
      ),
      el(
        'div',
        {
          display: 'flex',
          color: CARD_TOKENS.muted,
          fontFamily: 'Inter',
          fontWeight: 500,
          fontSize: 20,
          letterSpacing: 2,
        },
        badge ? `${badge}  ·  ${eyebrow}` : eyebrow
      ),
    ]
  );
}

function body(props: CardProps): CardNode {
  const children: CardNode[] = [
    el(
      'div',
      {
        color: CARD_TOKENS.title,
        fontFamily: 'Space Grotesk',
        fontWeight: 700,
        fontSize: titleSize(props.title),
        lineHeight: 1.08,
        letterSpacing: -1.5,
        lineClamp: 3,
        textOverflow: 'ellipsis',
      },
      props.title
    ),
  ];
  if (props.description) {
    children.push(
      el(
        'div',
        {
          marginTop: 24,
          color: CARD_TOKENS.muted,
          fontFamily: 'Inter',
          fontWeight: 400,
          fontSize: 26,
          lineHeight: 1.4,
          lineClamp: 2,
          textOverflow: 'ellipsis',
        },
        props.description
      )
    );
  }
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      flex: 1,
      width: '100%',
      paddingTop: 24,
      paddingBottom: 24,
    },
    children
  );
}

function accentBar(variant: CardVariant): CardNode {
  return el('div', {
    width: 120,
    height: 3,
    backgroundColor: VARIANT_ACCENTS[variant],
  });
}

/** Default card centers the book mark; every page variant uses the article frame. */
function defaultBody(props: CardProps): CardNode {
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 1,
      width: '100%',
      gap: 24,
    },
    [
      el(
        'div',
        {
          color: CARD_TOKENS.title,
          fontFamily: 'Space Grotesk',
          fontWeight: 700,
          fontSize: 120,
        },
        '</>'
      ),
      el(
        'div',
        {
          color: CARD_TOKENS.title,
          fontFamily: 'Space Grotesk',
          fontWeight: 700,
          fontSize: 72,
        },
        props.title
      ),
      el(
        'div',
        {
          color: CARD_TOKENS.muted,
          fontFamily: 'Inter',
          fontSize: 30,
        },
        props.description
      ),
      el('div', {
        width: 300,
        height: 3,
        marginTop: 12,
        backgroundColor: VARIANT_ACCENTS.default,
      }),
    ]
  );
}

export function buildCardTree(props: CardProps): CardNode {
  const rootStyle = {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column' as const,
    backgroundColor: CARD_TOKENS.background,
    padding: 72,
    boxSizing: 'border-box' as const,
  };
  if (props.variant === 'default') {
    return el('div', rootStyle, [defaultBody(props)]);
  }
  return el('div', rootStyle, [
    topRow(props),
    body(props),
    accentBar(props.variant),
  ]);
}
