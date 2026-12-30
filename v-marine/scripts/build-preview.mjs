/**
 * Builds the Rise 60 Studio as a small static site that opens without Next.js,
 * for sending a preview: node scripts/build-preview.mjs [out-dir]
 */
import { build } from "esbuild";
import { copyFile, mkdir, writeFile } from "node:fs/promises";

const out = process.argv[2] ?? "preview";
await mkdir(out, { recursive: true });
await build({
  stdin: {
    contents: `import { createRoot } from "react-dom/client"; import Studio from "./src/studio/Studio";
      createRoot(document.getElementById("root")!).render(<Studio logo="v-mark.png" fallback="rise60-studio.webp" />);`,
    resolveDir: process.cwd(), loader: "tsx",
  },
  bundle: true, splitting: true, format: "esm", target: "es2022", jsx: "automatic", minify: true, outdir: out, entryNames: "studio", chunkNames: "[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", logLevel: "warning",
});
await copyFile("public/media/v-mark.png", `${out}/v-mark.png`);
await copyFile("public/media/rise60-studio.webp", `${out}/rise60-studio.webp`);
await writeFile(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Rise 60 Studio</title>
<meta name="claude:search" content="Rise 60 Studio is a 3D yacht configurator by V-Marine. A client picks finishes, furniture and equipment, drags each item to its place on the main deck, flybridge or hull, then sees the finished houseboat at sea by day, sunset or night with numbered deck plans and a build sheet. Also called a boat designer or houseboat configurator.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Manrope:wght@500;600;700&display=swap">
<link rel="stylesheet" href="studio.css">
<style>html,body{margin:0;height:100%;background:#0b1214;color:#f1ece4;font-family:Manrope,system-ui,sans-serif;color-scheme:dark}</style>
</head>
<body>
<div id="root"></div>
<script type="module" src="studio.js"></script>
</body>
</html>
`);
