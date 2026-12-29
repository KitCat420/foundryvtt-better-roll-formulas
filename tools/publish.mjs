/**
 * Adds the version that has been built to the package's page on foundryvtt.com.
 * With --dry-run, Foundry only checks the request and doesn't save anything.
 *
 * FOUNDRY_RELEASE_TOKEN is the "Package Release Token" from the package's edit page.
 * See https://foundryvtt.com/article/package-release-api/
 */
import fs from "node:fs/promises";

const { RELEASE_TAG: tag, FOUNDRY_RELEASE_TOKEN: token } = process.env;
if (!tag) throw new Error("RELEASE_TAG is required");
if (!token) throw new Error("The secret FOUNDRY_RELEASE_TOKEN is missing");

const dryRun = process.argv.includes("--dry-run");
const { id, version, url, compatibility } = JSON.parse(
  await fs.readFile(new URL("../dist/module.json", import.meta.url), "utf8"),
);

const response = await fetch("https://foundryvtt.com/_api/packages/release_version/", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: token },
  body: JSON.stringify({
    id,
    "dry-run": dryRun,
    release: {
      version,
      // The manifest of this version, while the one in module.json always points to the latest
      manifest: `${url}/releases/download/${tag}/module.json`,
      notes: `${url}/releases/tag/${tag}`,
      compatibility: {
        minimum: compatibility.minimum,
        verified: compatibility.verified,
        maximum: compatibility.maximum ?? "",
      },
    },
  }),
});

const text = await response.text();
let status;
try {
  ({ status } = JSON.parse(text));
} catch {
  // Not JSON, so the request has failed
}
if (!response.ok || status !== "success") {
  throw new Error(`foundryvtt.com refused version ${version} (${response.status}): ${text.slice(0, 1000)}`);
}
console.log(dryRun ? `Dry run: foundryvtt.com would accept version ${version}` : `Added version ${version} to foundryvtt.com`);
