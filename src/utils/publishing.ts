// Production content is selected once, when Astro builds the static site.
// Local previews can opt into drafts and scheduled content together.
export const includeUnpublished =
  import.meta.env.DEV && import.meta.env.PUBLIC_SHOW_DRAFTS === "true";

// Freeze the cutoff so every route in one build sees the same publication state.
const publicationCutoff = Date.now();

export const isPublishTimeReached = (publishAt?: Date): boolean =>
  !publishAt || publishAt.valueOf() <= publicationCutoff;
