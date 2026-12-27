---
stage: verify
---

# 36: Läuft `minimap serve` unter Linux ohne Anzeige?

**What to build:** Ein Lauf in der CI unter Linux ohne Anzeige startet `minimap serve` und fragt `core.status`; das Ticket hält fest, ob das Programm der App dort läuft und was es dafür braucht.

**Type:** task

**Blocked by:** 34

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 20, 157

**Anforderungen:** A1

Der Spike lief nur unter Windows; die E2E-Läufe unter Linux starten sich heute unter `xvfb-run`. Beide Ausgänge schließen das Ticket (E20): Ein Scheitern an Electron hält das Inkrement nicht auf.

## Abnahmekriterien

- [x] Ein Lauf der CI unter Linux ohne `xvfb` und ohne `DISPLAY` startet `minimap serve` aus dem gebauten Programm und fragt `core.status` über die CLI. Die Antwort unter `## Answer` nennt den Lauf mit Link und sein Ergebnis: die Hülle der Antwort oder die Fehlerzeilen des Starts.
  - Prüfung: standard · Der verlinkte Lauf zeigt den Start ohne Anzeige und die Antwort oder den Fehler · manual
  - Beleg: befehl · scripts/lib/serve-verdict.mjs; je Kriterium beurteilt im Review `linux-ohne-anzeige.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Die Antwort zieht die Folge aus dem Ergebnis. Läuft der Kern, nennt sie die Schalter, die Electron dafür braucht, und schlägt vor, wo der Lauf dauerhaft läuft (je Push oder im Nachtlauf). Scheitert der Start an Electron, nennen der Plan und der Abschnitt „Zielarchitektur“ in `docs/architecture.md` den Befund unter „Offen“ mit Verweis auf dieses Ticket.
  - Prüfung: review · Schalter und Laufzeit stehen im Lauf, oder der offene Punkt steht an beiden Stellen · manual
  - Beleg: befehl · scripts/lib/serve-verdict.mjs; je Kriterium beurteilt im Review `linux-ohne-anzeige.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Answer

**Ja: Der Kern läuft unter Linux ohne Anzeige aus dem gebauten Paket und antwortet, in der CI und lokal.**

**Lauf der CI:** [Electron E2E 51830089495](https://github.com/Luis85/Minimap-Fork/actions/runs/51830089495) vom 2026-12-25 auf `a167a07dc40ce7b85dc10a60644cf45852158f61`, Job „Linux / Paket“, Schritt „Starte den Kern ohne Anzeige“, grün in rund 2 s:

```
minimap serve: Kern bereit nach 1256 ms
Aufruf des Kerns: …/dist/linux-unpacked/minimap serve --ozone-platform=headless
minimap core status --json (Exitcode 0):
{"apiVersion":"1.8","ok":true,"result":{"appVersion":"0.1.0","apiVersion":"1.8","window":"none","access":"see"}}
```

**Lokal gemessen** am 2026-12-25 in einem Linux-Container (x64, Kernel 6.18, Electron 45.7.0) ohne `DISPLAY`, `WAYLAND_DISPLAY` und `xvfb-run`, als gewöhnlicher Nutzer, mit dem Paket aus `electron-builder --linux` (`dist/linux-unpacked`). Der Lauf ist derselbe Befehl wie in der CI, `node scripts/package/serve-linux-package.mjs`:

```
minimap serve: Kern bereit nach 1254 ms
Aufruf des Kerns: …/dist/linux-unpacked/minimap serve --ozone-platform=headless
minimap core status --json (Exitcode 0):
{"apiVersion":"1.8","ok":true,"result":{"appVersion":"0.1.0","apiVersion":"1.8","window":"none","access":"see"}}

Kern ohne Anzeige gestartet, core.status beantwortet, mit Strg+C beendet.
```

Client-Token und Zugriff `see` legt das Skript vorab in ein frisches Profil, weil die CLI sie erst mit 35 erteilt.

**Was Electron braucht:**

- **`--ozone-platform=headless`**, sonst nichts. Die CLI setzt den Schalter selbst, wenn beide Variablen fehlen (`displaySwitches` in `src/main/adapters/core-launcher.ts`). Ohne ihn endet das Programm mit „Missing X server or $DISPLAY“. Fenster kann dieser Kern nicht öffnen.
- **Nicht als root.** Dort endet `minimap serve` mit `start-failed` und „Running as root without --no-sandbox is not supported“. Das trifft viele Container. Dabei bleibt es (E286): Der Befehl lehnt als root ab, künftig mit eigenem Grund und dem Satz, ihn als gewöhnlicher Nutzer zu starten; das baut ein eigenes Ticket.
- **Erlaubte User-Namespaces** für die Sandbox von Chromium. Ubuntu 24.04 sperrt sie; der Paketjob erlaubt sie schon für den Starttest mit Anzeige. Ob der Kern ohne Fenster auch mit der Sperre startet, ist nicht gemessen.

**Wo der Lauf steht:** als Schritt „Starte den Kern ohne Anzeige“ im Job „Paket“ von `electron-e2e-plattform.yml`, nur unter Linux, nach dem Bau und dem Starttest.

**Vorschlag für den dauerhaften Ort:** dort lassen, also bei jedem Push auf einen bereiten Pull Request und nachts. Der Schritt braucht in der CI rund 2 s, lokal 1,4 bis 1,7 s (sechs Läufe), und baut nichts selbst. Im Entwurf läuft der Paketjob nicht. Von Hand startet ihn `gh workflow run electron-e2e.yml --ref <Branch>`.

## Comments

- 2026-12-24: Von einer Recherche zu einer Aufgabe gemacht (E157), damit ein Orchestrator-Lauf das Ticket baut. Kriterien unverändert.
- 2026-12-25 (Entscheidung des Nutzers, „alles akzeptiert“, übermittelt vom Art-Director): E286: `minimap serve` als root unter Linux wird abgelehnt, künftig mit eigenem Grund und dem Satz, es als gewöhnlicher Nutzer zu starten. Eigenes Ticket, nicht Teil von 36.
- 2026-12-25 (M2-45 aus dem zweiten Review): `scripts/package/serve-linux-package.mjs` läuft in keinem Test und zählt in `quality:health` darum mit 0 % Coverage; drei Funktionen lagen über der Schwelle. Die Urteile des Laufs stehen jetzt in `scripts/lib/serve-verdict.mjs` mit Tests, der Rest ist geteilt. Ausgabe und Exitcode sind gleich geblieben, am neu gebauten Paket nachgeprüft (Kern bereit nach 2004 ms, als gewöhnlicher Nutzer).
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
