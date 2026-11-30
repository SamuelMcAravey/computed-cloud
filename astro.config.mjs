// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import { execSync } from "node:child_process";
import tailwindcss from "@tailwindcss/vite";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import expressiveCode from "astro-expressive-code";
import mermaid from "astro-mermaid";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import { remarkCallouts } from "./src/utils/remark-callouts.js";
import { rehypeImageFigure } from "./src/utils/rehype-figure.js";
import { expressiveCodeOptions } from "./src/utils/expressive-code.js";
import pagefind from "astro-pagefind";

// Content-first blog defaults:
// - missing images fall back to a visible placeholder instead of silently vanishing
// - Markdown supports callouts, Mermaid, and figure wrapping for article content
const USE_MISSING_IMAGE_PLACEHOLDER = true;
const MISSING_IMAGE_PLACEHOLDER_SRC = "/assets/image-missing.svg";
const SITEMAP_EXCLUDED_PATHS = new Set(["/prior-art", "/prior-art/"]);

const buildSha = (() => {
  const candidate =
    process.env.WORKERS_CI_COMMIT_SHA ??
    process.env.CF_PAGES_COMMIT_SHA ??
    process.env.GITHUB_SHA;

  if (candidate) {
    return candidate.trim();
  }

  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
})();

// https://astro.build/config
export default defineConfig({
  site: "https://computedcloud.com",
  // Preserve Astro 6 and earlier whitespace behavior while moving to Astro 7.
  compressHTML: true,
  fonts: [
    {
      name: "Inter",
      cssVariable: "--font-inter",
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [
              "./node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
            ],
            weight: "100 900",
            style: "normal",
          },
        ],
      },
      weights: ["100 900"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
      optimizedFallbacks: false,
    },
    {
      name: "Space Grotesk",
      cssVariable: "--font-space-grotesk",
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [
              "./node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
            ],
            weight: "300 700",
            style: "normal",
          },
        ],
      },
      weights: ["300 700"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
      optimizedFallbacks: false,
    },
    {
      name: "IBM Plex Mono",
      cssVariable: "--font-ibm-plex-mono",
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [
              "./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
            ],
            weight: 400,
            style: "normal",
          },
          {
            src: [
              "./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
            ],
            weight: 500,
            style: "normal",
          },
        ],
      },
      weights: [400, 500],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["monospace"],
      optimizedFallbacks: false,
    },
  ],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "connect-src 'self' https:",
        "font-src 'self' data:",
        "form-action 'self'",
        "frame-src 'none'",
        "img-src 'self' data: blob:",
        "manifest-src 'self'",
        "media-src 'self'",
        "object-src 'none'",
        "worker-src 'self' blob:",
      ],
      scriptDirective: {
        resources: [
          "'self'",
          "https://static.cloudflareinsights.com",
          // Expressive Code emits these fixed enhancement modules inline.
          "'sha256-/L6oJt5JEP742F9EMuJPFRv8oiyzegAkc3eu2ttsxYY='",
          "'sha256-MmK3JCCe2/4XkemJMv68I+onhvH3caMCNZx0VcPtT6o='",
        ],
      },
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          {
            // astro-mermaid injects this fixed stylesheet at runtime.
            resource: "'sha256-HML5mmlTXRKatCHfJVIHuU1sdIz4wzfnMthYpDehy8s='",
            kind: "element",
          },
          {
            // Expressive Code emits this fixed stylesheet inline.
            resource: "'sha256-gpHnxPahT0FM9rm1b/rnyrMtIKSALyE9CJMxC+185Mk='",
            kind: "element",
          },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
    },
  },
  vite: {
    define: {
      "import.meta.env.PUBLIC_BUILD_SHA": JSON.stringify(buildSha),
    },
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) => !SITEMAP_EXCLUDED_PATHS.has(new URL(page).pathname),
    }),
    expressiveCode(expressiveCodeOptions),
    mermaid({
      theme: "neutral",
      autoTheme: true,
    }),
    pagefind(),
  ],
  markdown: {
    processor: unified({
      syntaxHighlight: false,
      remarkPlugins: [remarkGfm, remarkDirective, remarkCallouts],
      rehypePlugins: [
        [
          rehypeImageFigure,
          {
            missingImage: USE_MISSING_IMAGE_PLACEHOLDER ? "placeholder" : "remove",
            placeholderSrc: MISSING_IMAGE_PLACEHOLDER_SRC,
          },
        ],
      ],
    }),
  },
});
