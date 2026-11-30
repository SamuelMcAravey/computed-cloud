import type { CollectionEntry } from "astro:content";
import { includeUnpublished, isPublishTimeReached } from "./publishing";

export const isPostPublished = (post: CollectionEntry<"blog">): boolean =>
  includeUnpublished ||
  (!post.data.draft && isPublishTimeReached(post.data.publishAt));

export const normalizeTag = (tag: string): string =>
  tag.trim().toLowerCase().replace(/\s+/g, "-");

const stripDatePrefix = (value: string): string =>
  value.replace(/^\d{4}-\d{2}-\d{2}-/, "");

// Allow a stable custom slug while still supporting dated filenames.
export const getPostSlug = (post: CollectionEntry<"blog">): string =>
  post.data.slug ? normalizeTag(post.data.slug) : stripDatePrefix(post.id);

export const byNewest = (a: CollectionEntry<"blog">, b: CollectionEntry<"blog">) =>
  b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
