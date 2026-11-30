import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const distDirectory = path.resolve("dist");

const findHtmlFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return findHtmlFiles(entryPath);
      return entry.isFile() && entry.name.endsWith(".html") ? [entryPath] : [];
    })
  );
  return nested.flat();
};

const sha256 = (content) =>
  `sha256-${createHash("sha256").update(content).digest("base64")}`;

const htmlFiles = await findHtmlFiles(distDirectory);
const failures = [];

for (const htmlFile of htmlFiles) {
  const html = await readFile(htmlFile, "utf8");
  const csp =
    html.match(
      /<meta\s+http-equiv=["']content-security-policy["']\s+content="([^"]+)"/i
    )?.[1] ??
    html.match(
      /<meta\s+http-equiv=["']content-security-policy["']\s+content='([^']+)'/i
    )?.[1];

  if (!csp) {
    failures.push(`${path.relative(distDirectory, htmlFile)}: missing CSP meta tag`);
    continue;
  }

  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/(?:^|\s)src\s*=/.test(match[1]))
    .filter((match) => {
      const type = match[1].match(/(?:^|\s)type=["']([^"']+)["']/i)?.[1];
      return !type || type === "module" || /(?:java|ecma)script/i.test(type);
    })
    .map((match) => match[2]);

  const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(
    (match) => match[1]
  );

  for (const script of inlineScripts) {
    const hash = sha256(script);
    if (!csp.includes(`'${hash}'`)) {
      failures.push(
        `${path.relative(distDirectory, htmlFile)}: inline script is missing ${hash}`
      );
    }
  }

  for (const style of inlineStyles) {
    const hash = sha256(style);
    if (!csp.includes(`'${hash}'`)) {
      failures.push(
        `${path.relative(distDirectory, htmlFile)}: inline style is missing ${hash}`
      );
    }
  }
}

if (failures.length > 0) {
  console.error("CSP validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`CSP validation passed for ${htmlFiles.length} HTML pages.`);
