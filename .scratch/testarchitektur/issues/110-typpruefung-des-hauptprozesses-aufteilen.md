---
stage: verify
---

# 110: Die Typprüfung des Hauptprozesses braucht weniger Speicher

**What to build:** `tsconfig.node.json` prüft Quellen und Tests nicht mehr in einem Lauf, damit die Typprüfung unter 3 GB je Lauf bleibt und nicht mit jedem Paket an eine Grenze wächst.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Der Lauf umfasst 8.550 Dateien und brauchte am 27. Dezember 2026 4,6 GB, 8 Prozent mehr als zwei Schnitte davor. In der CI brach er am Limit von 4 GB ab, und danach lief keine weitere Prüfung. Er hat jetzt 6 GB wie `vue-tsc`; das verschiebt die Grenze nur.

## Abnahmekriterien

- [x] Quellen und Tests des Hauptprozesses haben je ein eigenes Projekt, verbunden über Projektverweise oder getrennte Läufe; jede Datei wird weiter geprüft.
  - Prüfung: standard · Liste der Dateien vorher und nachher gleich · manual
  - Beleg: befehl · `--listFilesOnly` ohne node_modules: 7.058 Dateien vorher, dieselben 7.058 in den drei Teilen, dazu die zwei neuen dieses Tickets; getrennte Läufe statt eigener Projekte, siehe Kommentar · ba3ad3716c
  - Beleg: test · typecheck-parts.test.ts: jede Datei von tsconfig.node.json in genau einem Teil · ba3ad3716c
- [x] Kein Lauf braucht mehr als 3 GB, gemessen mit `--extendedDiagnostics`; die Dauer von `npm run typecheck` wächst nicht.
  - Prüfung: standard · Messung vorher und nachher im Ticket · manual
  - Beleg: befehl · höchstens 2,8 GB je Teil; `npm run typecheck` 122 und 135 s statt 126 s, siehe Kommentar · ba3ad3716c
- [x] Die Probe „Entfernen“, `check:fast` und die CI nutzen dieselbe Aufteilung (`projectChecks`).
  - Prüfung: standard · Unit-Tests der Skripte · manual
  - Beleg: test · tests/unit/scripts, 1.835 bestanden · ba3ad3716c
  - Beleg: befehl · `npm run probe:remove -- canvas` grün über die Teile · ba3ad3716c

## Comments

- 2026-12-27: Gemessen: `7190728d5b` 8.432 Dateien, 1,53 Mio. Typen, 4,25 GB; `bc3f27ef00` 8.526 Dateien, 1,65 Mio. Typen, 4,49 GB; gemeinsamer Stand mit allen Paketen 8.550 Dateien, 1,66 Mio. Typen, 4,60 GB. Das Wachstum ist gleichmäßig, kein einzelner Typ fällt auf. Rot in den Läufen des Forks auf `bbd39ddff0`.
- 2026-12-27, umgesetzt: `tsconfig.node.json` bleibt ein Projekt. `scripts/quality/typecheck-part.mjs` lädt je Lauf die Dateien eines Teils mit ihren Importen und prüft nur, was kein anderer Teil nennt; die Teile stehen in `scripts/lib/typecheck-parts.mjs`. Gemessen auf Linux, 4 Kerne, 16 GB, Node 24, ohne Stand in `.tsbuildinfo/`:

  | Lauf | Dateien | Typen | Speicher | Dauer allein |
  | --- | --- | --- | --- | --- |
  | vorher, alles | 8.587 | 1,66 Mio. | 4,6 GB | 77 bis 90 s |
  | Teil `quellen` (Quellen, Tests von `src/shared`) | 5.528 | 1,07 Mio. | 2,7 bis 2,8 GB | 41 s |
  | Teil `tests-main` | 5.752 | 0,72 Mio. | 2,4 GB | 25 s |
  | Teil `tests` (IPC, App, Agenten-Zugriff, alles Übrige) | 6.447 | 0,71 Mio. | 2,4 GB | 25 s |

  `npm run typecheck` ganz: vorher 126 s, nachher 135 und 122 s, direkt nacheinander auf dem sonst ruhigen Rechner; der längste Schritt ist jedes Mal `vue-tsc`. Summe aller Prozesse höchstens 8,8 statt 10,2 GB. Kleiner Rechner (nacheinander, ohne `vue-tsc`): 113 s vorher und nachher. Mit Stand 20 s.
- 2026-12-27, Heap: je Teil 4 GB, also gut 1,2 GB Reserve über dem größten Teil. Über 3 GB meldet der Lauf den Teil zum Aufteilen, in der CI als Warnung; er scheitert daran nicht. Bis dahin bleiben dem Teil `quellen` rund 0,2 GB.
- 2026-12-27, verworfen: Eigene tsconfigs je Teil (`tsc` prüft alle geladenen Quellen noch einmal; allein `tests/unit/main` 3,8 GB und 65 s, die übrigen Tests 3,5 GB und 55 s). Projektverweise (rund 250 Fehler beim Erzeugen der Deklarationen, TS4058, TS4023, TS7056; bräuchte Umbau der Quellen). Vier Teile mit den Quellen allein (168 statt 140 s, weil jeder Teil gemeinsame Typen neu herleitet); darum stehen die Tests von `src/shared` neben den Quellen. Die Teile in zwei Bahnen neben `vue-tsc` (Speicher des Rechners erschöpft).
- 2026-12-27, Abweichung: Quellen und Tests haben kein je eigenes Projekt, sondern getrennte Läufe über eines, und der Teil `quellen` enthält auch Tests. Rund 110 Dateien, die das Projekt nur über Importe erreicht (`tests/support`, `fixtures`), prüft jeder Teil, der sie lädt, also teils doppelt.
- 2026-12-27, Gegenprobe: je ein Typfehler in `src/main`, `tests/unit/shared`, `tests/unit/main/git`, `tests/unit/main/ipc` und einem neuen Ordner unter `tests/files` wurde von genau einem Teil gemeldet, auch mit vorhandenem Stand.
- 2026-12-27, offen: Kein CI-Lauf dieses Stands, nicht gepusht; macOS und Windows ungeprüft. `vue-tsc` belegte in einer Messung 6,0 GB bei 6 GB Heap (`--extendedDiagnostics`, ohne Stand) und ist der nächste Kandidat; dieses Ticket ändert nur seinen jungen Speicher (rund 15 Prozent schneller).
- 2026-12-27, nach der Prüfung (P2): Zwei globale Typen, die sich über Teilgrenzen widersprechen, meldete kein Teil. Jetzt stehen `declare global`, `declare module '…'`, `/// <reference types>` und Dateien ohne Import und Export nur in `.d.ts` des Projekts, die jeder Teil lädt; die beiden Erweiterungen von `ImportMetaEnv` stehen in `src/main/build-env.d.ts`. Die Typprüfung lehnt jede andere Stelle ab, auch in Dateien, die nur über Importe dazukommen (`scripts/lib/global-types.mjs`, über den Syntaxbaum), und ein Test prüft alle Dateien von `tsconfig.node.json`. Weil `skipLibCheck` Fehler in `.d.ts` verschweigt, prüft derselbe Test die `.d.ts` des Projekts ohne diese Option.
- 2026-12-27, bleibende Grenzen: Globale Typen aus einem Paket, das nur ein Teil importiert, sehen die anderen nicht. TS1149 (zwei Schreibweisen eines Dateinamens, nur unter Windows und macOS) fällt nur im selben Teil auf. `check:fast` meldet der Warteschlange jetzt 10 statt 8 GB; auf 16 GB läuft damit weiter eines nach dem anderen.
