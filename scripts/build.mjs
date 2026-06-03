import fs from "node:fs/promises";
import path from "node:path";
import { transformAsync } from "@babel/core";

const SOURCE_ORIGIN = "https://cdn3.ldstatic.com";
const DIST_DIR = "dist";
const targets = JSON.parse(await fs.readFile("targets.json", "utf8"));
const queue = [...new Set(targets)];
const seen = new Set();
const manifest = [];

await fs.rm(DIST_DIR, { recursive: true, force: true });

while (queue.length > 0) {
  const url = queue.shift();
  if (seen.has(url)) {
    continue;
  }
  seen.add(url);

  if (!url.startsWith(`${SOURCE_ORIGIN}/`) || !url.endsWith(".js")) {
    throw new Error(`不支持的目标地址: ${url}`);
  }

  const source = await fetchText(url);
  for (const dependency of findRelativeJsImports(source, url)) {
    if (!seen.has(dependency)) {
      queue.push(dependency);
    }
  }

  const transformed = await transformAsync(source, {
    filename: path.basename(new URL(url).pathname),
    sourceType: "unambiguous",
    presets: [
      [
        "@babel/preset-env",
        {
          targets: { ios: "16.3" },
          modules: false,
          bugfixes: true
        }
      ]
    ],
    assumptions: {
      privateFieldsAsProperties: true,
      setPublicClassFields: true
    },
    comments: false,
    compact: true,
    sourceMaps: false
  });

  const pathname = new URL(url).pathname;
  const outputPath = path.join(DIST_DIR, pathname);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, transformed.code);

  manifest.push({
    source: url,
    output: pathname,
    originalBytes: Buffer.byteLength(source),
    transformedBytes: Buffer.byteLength(transformed.code)
  });

  console.log(`built ${pathname}`);
}

await fs.writeFile(
  path.join(DIST_DIR, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);

await fs.writeFile(
  path.join(DIST_DIR, "index.html"),
  renderIndex(manifest)
);

function findRelativeJsImports(code, baseUrl) {
  const imports = new Set();
  const patterns = [
    /\bimport\s+(?:[^"'()]*?\s+from\s*)?["'](\.[^"']+\.js)["']/g,
    /\bexport\s+[^"']*?\s+from\s+["'](\.[^"']+\.js)["']/g,
    /\bimport\s*\(\s*["'](\.[^"']+\.js)["']\s*\)/g
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(code))) {
      imports.add(new URL(match[1], baseUrl).href);
    }
  }

  return imports;
}

async function fetchText(url, attempt = 1) {
  const response = await fetch(url, {
    headers: {
      "accept": "application/javascript,text/javascript,*/*;q=0.1",
      "user-agent": "Mozilla/5.0 linuxdo-bable/1.0"
    }
  });

  if (!response.ok) {
    if (attempt < 3 && response.status >= 500) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      return fetchText(url, attempt + 1);
    }
    throw new Error(`下载失败 ${response.status}: ${url}`);
  }

  return response.text();
}

function renderIndex(entries) {
  const rows = entries
    .map(
      (entry) => `<tr>
  <td><a href="${entry.output}">${entry.output}</a></td>
  <td>${entry.originalBytes}</td>
  <td>${entry.transformedBytes}</td>
</tr>`
    )
    .join("\n");

  return `<!doctype html>
<meta charset="utf-8">
<title>linuxdo-bable</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:24px;line-height:1.5}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #ddd;padding:6px 8px;text-align:left}
code{background:#f4f4f4;padding:2px 4px}
</style>
<h1>linuxdo-bable</h1>
<p>这些文件已按 <code>iOS Safari 16.3</code> 目标转译。</p>
<table>
<thead><tr><th>文件</th><th>原始字节</th><th>转译字节</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
`;
}
