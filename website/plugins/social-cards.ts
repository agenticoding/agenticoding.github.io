import type { Plugin, LoadContext } from '@docusaurus/types';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chapters, toolboxEntries } from '../chapters.ts';
import {
  planCard,
  renderPlan,
  type CardPlan,
} from '../src/social-cards/render.ts';
import type { DocumentCardMeta } from '../src/social-cards/types.ts';

const BOOK_IDS = [
  ...chapters.map((entry) => entry.id),
  ...toolboxEntries.map((entry) => entry.id),
] as const;

const CONCURRENCY = 4;

interface DocsLoadedContent {
  loadedVersions: Array<{
    docs: Array<{
      id: string;
      title: string;
      description: string;
    }>;
  }>;
}

/** allContent is keyed by plugin name+id; structure, not the key, identifies docs. */
function findDocs(
  allContent: Record<string, Record<string, unknown>>
): DocsLoadedContent {
  for (const byId of Object.values(allContent)) {
    for (const content of Object.values(byId)) {
      if (
        content &&
        typeof content === 'object' &&
        Array.isArray((content as DocsLoadedContent).loadedVersions)
      ) {
        return content as DocsLoadedContent;
      }
    }
  }
  throw new Error(
    'social-cards: docs plugin content not found in allContent; cannot build chapter cards'
  );
}

function absoluteCardUrl(context: LoadContext, fileName: string): string {
  const base = context.siteConfig.url.replace(/\/$/, '');
  const basePath = context.siteConfig.baseUrl.replace(/\/?$/, '/');
  return `${base}${basePath}og/${fileName}`;
}

async function renderMissing(
  plans: CardPlan[],
  outputDir: string,
  fontsDir: string
): Promise<void> {
  const pending = [...plans];
  const worker = async (): Promise<void> => {
    for (let plan = pending.shift(); plan; plan = pending.shift()) {
      const png = await renderPlan(plan, { fontsDir });
      await writeFile(join(outputDir, plan.fileName), png);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
}

async function pruneStale(outputDir: string, keep: Set<string>): Promise<void> {
  const existing = await readdir(outputDir);
  await Promise.all(
    existing
      .filter((name) => name.endsWith('.png') && !keep.has(name))
      .map((name) => unlink(join(outputDir, name)))
  );
}

export default function socialCardsPlugin(context: LoadContext): Plugin {
  const ogDir = join(context.siteDir, 'static', 'og');
  const fontsDir = join(context.siteDir, '..', 'scripts', 'fonts');

  return {
    name: 'social-cards',
    async allContentLoaded({ allContent, actions }) {
      const docsContent = findDocs(
        allContent as Record<string, Record<string, unknown>>
      );
      const docs = docsContent.loadedVersions[0]?.docs ?? [];
      const docsById = new Map(docs.map((doc) => [doc.id, doc]));
      const missing = BOOK_IDS.filter((id) => !docsById.has(id));
      if (missing.length > 0) {
        throw new Error(
          `social-cards: book entries with no loaded doc: ${missing.join(', ')}`
        );
      }

      const plans = await Promise.all(
        BOOK_IDS.map((id) => {
          const doc = docsById.get(id)!;
          return planCard(
            { id: doc.id, title: doc.title, description: doc.description },
            { fontsDir }
          );
        })
      );

      await mkdir(ogDir, { recursive: true });
      const existing = new Set(await readdir(ogDir));
      const toRender = plans.filter((plan) => !existing.has(plan.fileName));
      await renderMissing(toRender, ogDir, fontsDir);
      await pruneStale(ogDir, new Set(plans.map((plan) => plan.fileName)));

      const socialCards: Record<string, DocumentCardMeta> = {};
      for (const plan of plans) {
        socialCards[plan.id] = {
          url: absoluteCardUrl(context, plan.fileName),
          width: 1200,
          height: 630,
          alt: plan.alt,
        };
      }
      await writeFile(
        join(ogDir, 'manifest.json'),
        JSON.stringify({ cards: socialCards }, null, 2)
      );
      actions.setGlobalData({ socialCards });
    },
  };
}
