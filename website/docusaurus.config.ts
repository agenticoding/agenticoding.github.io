import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import { lightTheme, darkTheme } from './src/prism-theme';
import {
  applyBookLastUpdate,
  getBookLastUpdatedAt,
  shouldInjectBookDate,
} from './src/utils/bookLastUpdated';
import socialCardsPlugin from './plugins/social-cards';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const isTauri = process.env.TAURI_BUILD === '1';
const editUrl = isTauri
  ? undefined
  : 'https://github.com/agenticoding/agenticoding.github.io/tree/main/website/';

const config: Config = {
  title: 'Agentic Coding',
  tagline: 'A structured methodology for agentic development',
  favicon: 'img/favicon.ico',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: 'https://agenticoding.ai',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',

  // Analytics (stripped in Tauri builds — no network assumption)
  scripts: isTauri
    ? []
    : [
        {
          src: 'https://cloud.umami.is/script.js',
          defer: true,
          'data-website-id': 'a4797962-f344-4828-8278-8bf6dff239bb',
        },
      ],

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'agenticoding', // Usually your GitHub org/user name.
  projectName: 'agenticoding.github.io', // Usually your repo name.
  deploymentBranch: 'gh-pages',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  // Route-style /page#anchor links fail CI too; markdown.hooks below covers
  // relative .md/.mdx links, onBrokenAnchors the resolved page anchors.
  onBrokenAnchors: 'throw',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Favicon + theme-color meta tags
  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        href: '/img/icon.svg',
        type: 'image/svg+xml',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        href: '/img/apple-touch-icon.png',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'theme-color',
        content: '#ffffff',
        media: '(prefers-color-scheme: light)',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'theme-color',
        content: '#0d1117',
        media: '(prefers-color-scheme: dark)',
      },
    },
  ],

  markdown: {
    mermaid: true,
    // WHY: the homepage must show when the BOOK changed, not when `intro.mdx`
    // changed. The git-derived book date rides the documented `last_update`
    // front-matter override, which takes precedence over the per-file git date.
    // Other docs keep their own per-file date.
    // Production only: Docusaurus simulates per-file dates in dev for speed, so
    // injecting the real book date there would make the homepage disagree with
    // every chapter. Skip it in dev and let all pages share the dev fallback.
    parseFrontMatter: async ({
      filePath,
      fileContent,
      defaultParseFrontMatter,
    }) => {
      const parsed = await defaultParseFrontMatter({ filePath, fileContent });
      // Path check runs first: `getBookLastUpdatedAt()` spawns git, so only
      // resolve it for the one page that uses it (memoized after first call).
      if (shouldInjectBookDate(process.env.NODE_ENV, filePath)) {
        applyBookLastUpdate(
          parsed.frontMatter,
          filePath,
          getBookLastUpdatedAt()
        );
      }
      return parsed;
    },
    // Fail CI on broken anchors too — silent warn lets stale cross-references ship.
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/',
          exclude: [
            '**/_*.{js,jsx,ts,tsx,md,mdx}',
            '**/_*/**',
            '**/*.test.{js,jsx,ts,tsx}',
            '**/__tests__/**',
            '**/CLAUDE.md', // Exclude AI agent instructions from build
          ],
          editUrl,
          showLastUpdateTime: true,
          showLastUpdateAuthor: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themes: ['@docusaurus/theme-live-codeblock', '@docusaurus/theme-mermaid'],

  plugins: [
    socialCardsPlugin,
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['en'],
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        indexBlog: false,
        indexDocs: true,
        docsRouteBasePath: '/',
      },
    ],
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Preserve the pre-rename URL: the rename to Workflow Agents moved the
        // doc slug, which the auto redirects below no longer cover.
        redirects: [
          {
            from: '/structured-control-plane-agents',
            to: '/workflow-agents',
          },
          {
            from: '/docs/structured-control-plane-agents',
            to: '/workflow-agents',
          },
          {
            from: '/AI-Coding-Course/structured-control-plane-agents',
            to: '/workflow-agents',
          },
          {
            from: '/interactive-harness-agents',
            to: '/harness-agents',
          },
          {
            from: '/docs/interactive-harness-agents',
            to: '/harness-agents',
          },
          {
            from: '/AI-Coding-Course/interactive-harness-agents',
            to: '/harness-agents',
          },
          {
            from: '/retrieval-context-injection',
            to: '/retrieval-augmented-generation',
          },
          {
            from: '/docs/retrieval-context-injection',
            to: '/retrieval-augmented-generation',
          },
          {
            from: '/AI-Coding-Course/retrieval-context-injection',
            to: '/retrieval-augmented-generation',
          },
          {
            from: '/reliability-context-quality',
            to: '/retrieval-augmented-generation',
          },
          {
            from: '/docs/reliability-context-quality',
            to: '/retrieval-augmented-generation',
          },
          {
            from: '/AI-Coding-Course/reliability-context-quality',
            to: '/retrieval-augmented-generation',
          },
        ],
        createRedirects(existingPath) {
          const redirects = [`/AI-Coding-Course${existingPath}`];
          // Redirect old /docs/* URLs to new /* URLs after routeBasePath change
          if (!existingPath.startsWith('/docs')) {
            redirects.push(`/docs${existingPath}`);
          }
          return redirects;
        },
      },
    ],
  ],

  themeConfig: {
    // Social media preview card (Open Graph, Twitter Card)
    image: 'img/social-card.png',
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Agentic Coding',
      items: [
        {
          type: 'html',
          position: 'right',
          className: 'navbar-github-item',
          value:
            '<a class="navbar-github-link" href="https://github.com/agenticoding/agenticoding.github.io" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><g transform="translate(1.25 1)"><path d="M14.5 17c0-1 .5-4-1.5-4 2.5 0 4-1.5 4-3.5 0-1-.5-2-1-2.5.5-1.5 0-2.5 0-2.5s-1 0-2.5 1c-1.5-.5-4-.5-5.5 0C6.5 4 5.5 4 5.5 4s-.5 1 0 2.5c-.5.5-1 1.5-1 2.5 0 2 1.5 3.5 4 3.5-1 0-1.5 1-1.5 2v3"/><path d="M9 18c-1.5.5-3 0-4-1"/></g></svg></a>',
        },
      ],
    },
    prism: {
      theme: lightTheme,
      darkTheme: darkTheme,
      additionalLanguages: [
        'bash',
        'python',
        'yaml',
        'json',
        'markdown',
        'mermaid',
      ],
    },
    mermaid: {
      theme: { light: 'base', dark: 'dark' },
      options: {
        maxTextSize: 50000,
        fontFamily: "'Monaspace Neon', monospace",
      },
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
