// Check für Pull Requests (native-pull-requests/39): Trägt ein neues Ticket oder eine neue ADR eine Nummer, die auf
// `main`, im eigenen Branch oder in einem anderen offenen Pull Request schon eine andere Datei bezeichnet?
// Alles in einer Datei, ohne eigene Importe: Die Freigabe eines Checks gilt nur für dieses Skript.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const FOLDERS = ["docs/adr", ".scratch"];

/** `adr/68` oder `checks/17`; undefined für Dateien ohne eigene Nummer. */
export function numberKey(path) {
  const adr = /^docs\/adr\/(\d{4})-[^/]+\.md$/.exec(path);
  if (adr) return `adr/${Number(adr[1])}`;
  const ticket = /^\.scratch\/([^/]+)\/issues\/(\d+)-[^/]+\.md$/.exec(path);
  return ticket ? `${ticket[1]}/${Number(ticket[2])}` : undefined;
}

/** Dateien mit Nummer, die `head` gegenüber `base` neu hat. */
export const addedFiles = (base, head) => {
  const known = new Set(base);
  return head.filter((path) => numberKey(path) && !known.has(path));
};

/**
 * Die Kollisionen der neuen Dateien. `own`: `{ number?, base, head }`, `main`: Dateien auf main, `others`: andere Pull
 * Requests als `{ number, base, head }`, ohne GitHub Branches mit `branch` statt `number`; `base` und `head` sind Dateilisten.
 * `blocks` ist falsch, wenn der andere Pull Request ausweicht: Von zweien ändert der mit der höheren Nummer.
 */
export function findCollisions({ own, main, others }) {
  const ownBase = new Set(own.base);
  const ownHead = new Set(own.head);
  // Vom eigenen Branch umbenannt oder gelöscht: Die Nummer ist dort wieder frei.
  const mainFiles = main.filter(
    (path) => ownHead.has(path) || !ownBase.has(path),
  );
  const places = [
    { where: "im selben Branch", files: own.head, blocks: true },
    { where: "auf main", files: mainFiles, blocks: true },
    ...others.map((other) => ({
      where: other.branch ? `im Branch ${other.branch}` : `in #${other.number}`,
      files: addedFiles(other.base, other.head),
      blocks:
        !other.branch &&
        (own.number === undefined || own.number > other.number),
    })),
  ];
  const found = [];
  for (const file of addedFiles(own.base, own.head)) {
    // Mit main hereingeholt, nicht hier vergeben.
    if (main.includes(file)) continue;
    const seen = new Set();
    for (const { where, files, blocks } of places) {
      for (const other of files) {
        if (
          other === file ||
          seen.has(other) ||
          numberKey(other) !== numberKey(file)
        )
          continue;
        seen.add(other);
        found.push({ key: numberKey(file), file, other, where, blocks });
      }
    }
  }
  return found;
}

/** Der Bericht für die Ausgabe des Checks. */
export function report(collisions, notes) {
  const lines = notes.map((note) => `Hinweis: ${note}`);
  if (collisions.length === 0)
    return [...lines, "Keine Nummer ist doppelt vergeben."].join("\n");
  for (const { key, file, other, where, blocks } of collisions) {
    lines.push(
      `${blocks ? "DOPPELT" : "Hinweis"}: ${key}`,
      `  hier: ${file}`,
      `  ${where}: ${other}`,
      blocks
        ? "  Hier umnummerieren, samt Verweisen."
        : "  Vor dem Merge klären, wer umnummeriert.",
    );
  }
  return lines.join("\n");
}

const run = (program, args) =>
  execFileSync(program, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60_000,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const git = (...args) => run("git", args);
const works = (action) => {
  try {
    action();
    return true;
  } catch {
    return false;
  }
};

const filesAt = (commit) =>
  git("ls-tree", "-r", "-z", "--name-only", commit, "--", ...FOLDERS)
    .split("\0")
    .filter((path) => numberKey(path));

const state = (commit, main) => ({
  base: filesAt(git("merge-base", commit, main)),
  head: filesAt(commit),
});
const isAncestor = (older, newer) =>
  works(() => git("merge-base", "--is-ancestor", older, newer));

/** Die offenen Pull Requests von GitHub, mit ihren Commits im lokalen Objektspeicher. Legt keine Branches an. */
function openPulls() {
  const pulls = JSON.parse(
    run("gh", [
      "pr",
      "list",
      "--state",
      "open",
      "--limit",
      "200",
      "--json",
      "number,headRefOid",
    ]),
  );
  const missing = pulls.filter(
    ({ headRefOid }) =>
      !works(() => git("cat-file", "-e", `${headRefOid}^{commit}`)),
  );
  if (missing.length > 0) {
    const refs = missing.map(({ number }) => `refs/pull/${number}/head`);
    git(
      "fetch",
      "--quiet",
      "--no-tags",
      "--no-write-fetch-head",
      "origin",
      ...refs,
    );
  }
  return pulls.map(({ number, headRefOid }) => ({
    number,
    commit: headRefOid,
  }));
}

/** Ohne GitHub: die zuletzt geholten Branches, die nicht in main sind. */
const knownBranches = () =>
  git(
    "for-each-ref",
    "--no-merged=origin/main",
    "--format=%(objectname) %(refname:lstrip=3)",
    "refs/remotes/origin",
  )
    .split("\n")
    .filter(Boolean)
    .map((line) => ({
      commit: line.split(" ")[0],
      branch: line.slice(line.indexOf(" ") + 1),
    }));

function main() {
  const notes = [];
  if (!works(() => git("fetch", "--quiet", "--no-tags", "origin", "main")))
    notes.push(
      "origin ist nicht erreichbar. Verglichen wird mit dem zuletzt geholten main.",
    );
  const head = git("rev-parse", "HEAD");
  let pulls;
  let online = true;
  try {
    pulls = openPulls();
  } catch {
    online = false;
    pulls = knownBranches();
    notes.push(
      "GitHub antwortet nicht. Verglichen wird mit den lokal bekannten Branches; sie lassen den Check nicht scheitern.",
    );
  }
  const number = online
    ? pulls.find(({ commit }) => commit === head)?.number
    : undefined;
  const others = pulls
    // Gestapelte Pull Requests: Was einer vom anderen geerbt hat, ist keine Kollision.
    .filter(
      ({ commit }) => !isAncestor(commit, head) && !isAncestor(head, commit),
    )
    .map((pull) => ({ ...pull, ...state(pull.commit, "origin/main") }));
  const collisions = findCollisions({
    own: { number, ...state(head, "origin/main") },
    main: filesAt("origin/main"),
    others,
  });
  console.log(report(collisions, notes));
  console.log(
    `Verglichen mit main und ${others.length} ${online ? "offenen Pull Requests" : "lokal bekannten Branches"}.`,
  );
  if (collisions.some(({ blocks }) => blocks)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
