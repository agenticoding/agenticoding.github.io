import React, { type ReactNode } from 'react';
import { PageMetadata } from '@docusaurus/theme-common';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useGlobalData from '@docusaurus/useGlobalData';
import type { SocialCardsByDocId } from '../../../social-cards/types.ts';

interface SocialCardsPluginData {
  socialCards?: SocialCardsByDocId;
}

/**
 * Per-page social metadata. Swizzled from theme-classic's DocItem/Metadata:
 * the generated card replaces the site-wide default unless the page sets an
 * explicit image. Width/height/alt and the large-card type ship with it.
 */
export default function DocItemMetadata(): ReactNode {
  const { metadata, frontMatter, assets } = useDoc();
  const globalData = useGlobalData();
  const pluginData = globalData['social-cards']?.default as
    | SocialCardsPluginData
    | undefined;
  const card = pluginData?.socialCards?.[metadata.id];
  const explicitImage = assets.image ?? frontMatter.image;
  const image = explicitImage ?? card?.url;
  const generatedCard = card && !explicitImage ? card : undefined;

  return (
    <PageMetadata
      title={metadata.title}
      description={metadata.description}
      keywords={frontMatter.keywords}
      image={image}
    >
      {generatedCard ? (
        <>
          <meta property="og:type" content="article" />
          <meta property="og:image:type" content="image/png" />
          <meta
            property="og:image:width"
            content={String(generatedCard.width)}
          />
          <meta
            property="og:image:height"
            content={String(generatedCard.height)}
          />
          <meta property="og:image:alt" content={generatedCard.alt} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:image:alt" content={generatedCard.alt} />
        </>
      ) : null}
    </PageMetadata>
  );
}
