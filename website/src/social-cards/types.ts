/** Shared page-metadata shape exposed by the social-cards plugin as global data. */
export interface DocumentCardMeta {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export type SocialCardsByDocId = Record<string, DocumentCardMeta>;
