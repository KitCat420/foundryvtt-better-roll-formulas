/**
 * Builds the release package:
 *
 * - dist/package/    Module contents: bundled and minified script, manifest
 * - dist/module.zip  The above as archive
 * - dist/module.json The manifest
 *
 * The parser has to be generated first, which `npm run build` does.
 *
 * RELEASE_TAG and GITHUB_REPOSITORY are set by the release workflow, and fill in the version and URLs of the manifest.
 */
import { build } from "esbuild";
import { zipSync } from "fflate";
import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const out = path.join(dist, "package");
const { RELEASE_TAG: tag, GITHUB_REPOSITORY: repository } = process.env;

const files = {};
async function emit(name, content) {
  const target = path.join(out, name);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content);
  files[name] = new Uint8Array(await fs.readFile(target));
}

const read = (name) => fs.readFile(path.join(root, name), "utf8");

function getManifest(source) {
  const manifest = JSON.parse(source);
  if (!tag) return manifest;

  const version = tag.match(/^v?(\d+\.\d+\.\d+(?:-[\w.]+)?)$/)?.[1];
  if (!version) throw new Error(`Release tag "${tag}" is not a version such as v1.2.3`);
  if (!repository) throw new Error("GITHUB_REPOSITORY is required for release builds");

  const url = `https://github.com/${repository}`;
  return {
    ...manifest,
    version,
    url,
    bugs: `${url}/issues`,
    // The readme is not part of the package
    readme: `${url}/blob/${tag}/README.md`,
    manifest: `${url}/releases/latest/download/module.json`,
    download: `${url}/releases/download/${tag}/module.zip`,
  };
}

await fs.rm(dist, { recursive: true, force: true });

const manifest = getManifest(await read("module.json"));
const manifestJSON = JSON.stringify(manifest, null, 2) + "\n";
await emit("module.json", manifestJSON);

const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: manifest.esmodules,
  outbase: root,
  outdir: out,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  minify: true,
  // The name of the FunctionTerm class is stored in chat messages
  keepNames: true,
  format: "esm",
  target: "esnext",
  write: false,
});
for (const file of outputFiles) {
  await emit(path.relative(out, file.path).replaceAll("\\", "/"), file.contents);
}

await emit("LICENSE", await read("LICENSE"));

const zip = zipSync(files, { level: 9 });
await fs.writeFile(path.join(dist, "module.zip"), zip);
await fs.writeFile(path.join(dist, "module.json"), manifestJSON);

for (const [name, content] of Object.entries(files)) console.log(`${String(content.length).padStart(7)}  ${name}`);
console.log(`${String(zip.length).padStart(7)}  module.zip (${manifest.version})`);
