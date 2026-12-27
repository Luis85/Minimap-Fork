---
stage: verify
---

# 111: Die Typprüfung der Oberfläche braucht weniger Speicher

**What to build:** `vue-tsc` über `tsconfig.web.json` prüft nicht mehr alles in einem Lauf, damit es nicht mit dem nächsten Paket an seiner Speichergrenze abbricht.

**Type:** task

**Blocked by:** 110

**Status:** ready-for-agent

Der Lauf umfasst 8.740 Dateien und belegte am 27. Dezember 2026 6,06 GB bei einer Grenze von 6 GB für den Heap (`--max-old-space-size=6144`). Beim Überschreiten bricht er rot ab, er verschweigt nichts. `vue-tsc` meldet aber keinen Teilstand, und die CI prüft danach nichts weiter. Die Aufteilung aus 110 (`scripts/quality/typecheck-part.mjs`) lädt nur TypeScript, keine `.vue`-Dateien.

## Abnahmekriterien

- [x] Kein Lauf braucht mehr als 4 GB, und jede Datei wird weiter geprüft.
  - Prüfung: standard · Messung und Liste der Dateien vorher und nachher · manual
  - Beleg: befehl · höchstens 3,8 GB je Teil; `--listFilesOnly` ohne node_modules nennt dieselben 8.263 Dateien wie `vue-tsc` · 3270e23347
- [x] Kein Typfehler, den der eine Lauf meldete, bleibt unbemerkt, auch nicht zwischen den Teilen.
  - Prüfung: review · Gegenproben wie in 110: globale Typen, Komponenten mit Props aus einem anderen Teil · manual
  - Beleg: test · tests/unit/scripts/typecheck-vue.test.ts und typecheck-parts.test.ts · 3270e23347
  - Beleg: befehl · 136 und 141 absichtlich ausgelöste Fehler: die Teile melden dieselben Stellen und Nummern wie `vue-tsc` in einem Lauf · 3270e23347
- [x] `npm run typecheck` dauert höchstens etwa 25 s länger als vorher (E350, Nutzer, 27. Dezember 2026; vorher: „nicht länger“).
  - Prüfung: standard · Messung im Ticket · manual
  - Beleg: befehl · drei Paare, 7 bis 24 s länger, siehe Kommentare · 3270e23347

## Comments

27.12.2026 · Angelegt nach der Prüfung von 110.

- 2026-12-27, sofort (`0a9b802f10`): `vue-tsc` bekam 8 GB Heap, damit bis zur Aufteilung niemand steht.
- 2026-12-27, umgesetzt (`3270e23347`): `scripts/quality/typecheck-part.mjs` prüft auch `.vue`. `scripts/lib/vue-program.mjs` nutzt dafür die öffentlichen Funktionen, aus denen `vue-tsc` besteht: `createVueLanguagePlugin` aus `@vue/language-core` und `proxyCreateProgram` aus `@volar/typescript`, beide in der Fassung, die `vue-tsc` mitbringt. Zwei Eigenschaften gehören nicht zur öffentlichen Schnittstelle von TypeScript: die Option `allowNonTsExtensions` (setzt auch dessen Sprachdienst) und `version` an einer Quelldatei (setzt auch Volar). Fällt eine weg, wird der Lauf rot, er lässt nichts aus. Gemessen auf Linux, 4 Kerne, 16 GB, Node 24, ohne Stand:

  | Lauf | Dateien | Speicher | Dauer allein |
  | --- | --- | --- | --- |
  | vorher, `vue-tsc` | 8.740 | 6,1 GB | rund 120 s |
  | `web-vertrag` (`src/shared` und Tests) | 3.257 | 1,9 GB | 31 s |
  | `web-ansichten` (Oberfläche) | 5.013 | 3,4 bis 3,6 GB | 49 s |
  | `web-komponententests` (dazu Clickdummys) | 6.288 | 3,5 bis 3,7 GB | 40 s |
  | `web-tests` (übrige Tests) | 6.713 | 3,5 bis 3,8 GB | 39 s |

- 2026-12-27, globale Typen: Die Regel aus 110 gilt auch hier, auch in `.vue`. Dazu kam eine zweite: 16 Dateien aus Paketen (Vue, Pinia, xterm, Vite, Vitest und andere) und `@types/node` bringen globale Typen mit, die ein Teil nur lädt, wenn er das Paket importiert. Sie stehen in `tests/web/package-types.d.ts`; fehlt eines, wird der Lauf rot.
- 2026-12-27, offen, Kriterium 3: `npm run typecheck` dauert länger. Drei ungestörte Paare, vorher und nachher: 125 und 132 s, 113 und 137 s, 133 und 149 s. Jeder Teil übersetzt die Komponenten und leitet gemeinsame Typen neu her (zusammen rund 160 statt 120 s Rechenzeit); drei Bahnen gleichen das nicht ganz aus. Mit drei statt vier Teilen wäre es kürzer, dann läge einer aber schon heute an der Grenze von 4 GB. Alle Prozesse zusammen brauchen bis zu 10,4 statt 9,1 GB.
- 2026-12-27, bleibende Grenzen: Der Hauptprozess hat die Regel für Pakete nicht (Grenze aus 110). Dateien, die das Projekt nur über Importe erreicht, prüft jeder Teil, der sie lädt. Kein CI-Lauf, macOS und Windows ungeprüft, der Stand mit app-rahmen/133 ebenso.
- 2026-12-27, Nutzerentscheidung (E350): Abweichung angenommen, die längere Dauer ist der Preis für weniger als 4 GB je Teil.
- 2026-12-27, unabhängig geprüft (`4cd7812fec`): frei, kein verschwiegener Typfehler. Nennt Vue die Endung `.vue` nicht mehr, bricht der Lauf jetzt ab (`855ff60537`). Auf einem Rechner mit 8 GB reicht der Speicher für drei Bahnen nicht.
