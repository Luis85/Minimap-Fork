// Doppelte Ticket- und ADR-Nummern zwischen Branches (native-pull-requests/39).
import { describe, expect, it } from "vitest";
import {
  findCollisions,
  numberKey,
  report,
} from "../../../scripts/quality/nummern-kollision.mjs";

const old = ".scratch/git/issues/04-alt.md";
const mine = ".scratch/git/issues/05-meins.md";
const theirs = ".scratch/git/issues/5-anderes.md";
const own = (head: string[], number?: number) => ({
  base: [old],
  head,
  ...(number ? { number } : {}),
});

describe("numberKey", () => {
  it("kennt Tickets und ADRs, sonst nichts", () => {
    expect(numberKey(mine)).toBe("git/5");
    expect(numberKey("docs/adr/0068-checks.md")).toBe("adr/68");
    expect(numberKey("docs/adr/README.md")).toBeUndefined();
    expect(numberKey(".scratch/git/issues/assets/05-bild.png")).toBeUndefined();
  });
});

describe("findCollisions", () => {
  it("meldet eine Nummer, die auf main eine andere Datei trägt", () => {
    expect(
      findCollisions({
        own: own([old, mine]),
        main: [old, theirs],
        others: [],
      }),
    ).toEqual([
      {
        key: "git/5",
        file: mine,
        other: theirs,
        where: "auf main",
        blocks: true,
      },
    ]);
  });

  it("meldet zwei neue Dateien im selben Branch", () => {
    expect(
      findCollisions({
        own: own([old, mine, theirs]),
        main: [old],
        others: [],
      }),
    ).toHaveLength(2);
  });

  it("lässt von zwei Pull Requests nur den jüngeren scheitern", () => {
    const other = { number: 10, base: [old], head: [old, theirs] };
    const blocks = (number: number) =>
      findCollisions({
        own: own([old, mine], number),
        main: [old],
        others: [other],
      }).map((found) => found.blocks);
    expect(blocks(11)).toEqual([true]);
    expect(blocks(9)).toEqual([false]);
  });

  it("lässt einen nur lokal bekannten Branch nicht scheitern", () => {
    const other = { branch: "feature/x", base: [old], head: [old, theirs] };
    const [found] = findCollisions({
      own: own([old, mine]),
      main: [old],
      others: [other],
    });
    expect(found).toMatchObject({
      where: "im Branch feature/x",
      blocks: false,
    });
  });

  it("zählt dieselbe Datei, Geerbtes und alte Dopplungen nicht", () => {
    const twice = ".scratch/git/issues/04-schon-doppelt.md";
    const base = [old, twice];
    const others = [{ number: 1, base, head: [...base, mine] }];
    expect(
      findCollisions({
        own: { base, head: [...base, mine] },
        main: base,
        others,
      }),
    ).toEqual([]);
  });

  it("zählt eine Umbenennung mit gleicher Nummer nicht", () => {
    const renamed = ".scratch/git/issues/04-neuer-titel.md";
    expect(
      findCollisions({ own: own([renamed]), main: [old], others: [] }),
    ).toEqual([]);
  });

  it("trennt gleiche Nummern verschiedener Bereiche", () => {
    const elsewhere = ".scratch/checks/issues/05-anderes.md";
    expect(
      findCollisions({
        own: own([old, mine]),
        main: [old, elsewhere],
        others: [],
      }),
    ).toEqual([]);
  });
});

describe("report", () => {
  it("nennt beide Dateien, den Ort und die Hinweise", () => {
    const text = report(
      findCollisions({
        own: own([old, mine]),
        main: [old, theirs],
        others: [],
      }),
      ["ohne Netz"],
    );
    expect(text).toContain("Hinweis: ohne Netz");
    expect(text).toContain("DOPPELT: git/5");
    expect(text).toContain(`auf main: ${theirs}`);
  });
});
