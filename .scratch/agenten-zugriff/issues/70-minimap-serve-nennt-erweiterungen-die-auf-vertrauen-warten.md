# 70: `minimap serve` nennt Erweiterungen, die auf Vertrauen warten

**What to build:** `minimap serve` sagt beim Start in einer Zeile, dass Erweiterungen aus den Nutzerdaten auf das Vertrauen im Fenster warten. Heute starten sie ohne Fenster still nicht.

**Type:** task

**Blocked by:** erweiterungen/97

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 227, 269, 300

**Anforderungen:** A1

Meilenstein M3 (Folgerung, E300 nennt keinen). Ohne Fenster lädt eine unvertraute Erweiterung nicht (E227), und `minimap serve` fragt nicht nach dem Vertrauen; das bleibt so. Vertrauen gibt nur der Mensch im Fenster (A23).

Stellen, am Code gelesen (Stand `824affba38`): `src/main/app/minimap-serve.ts` gibt die Ereignisse des Kerns als Wörter aus (`heard`), `src/shared/agent-api/core-events.ts` hält ihre Form, `src/main/ipc/plugins/user-extensions.ts` kennt den Zustand `untrusted`, die Wörter stehen in `src/shared/i18n/de/agent-cli.ts` und `en/agent-cli.ts`.

**Nicht enthalten:** `minimap autopilot` und Erweiterungen aus dem Projektordner; E300 nennt nur `serve` und die Nutzerdaten.

## Abnahmekriterien

- [ ] Wartet beim Start mindestens eine Erweiterung aus den Nutzerdaten auf Vertrauen, gibt `minimap serve` genau eine Zeile aus, gleich wie viele es sind. Sie sagt auf Deutsch und Englisch aus dem Katalog, dass Erweiterungen warten und dass man ihnen im Fenster vertraut.
  - Prüfung: standard · Test mit einer und mit zwei unvertrauten Erweiterungen, je Sprache · manual
- [ ] Wartet keine, gibt es die Zeile nicht: keine Erweiterung, alle vertraut, oder nur der ausgenommene Entwicklungsordner.
  - Prüfung: standard · Test je Fall · manual
- [ ] Die Zeile ändert sonst nichts: Der Kern startet und wird bereit wie vorher, der Exitcode bleibt, `serve` stellt keine Frage, und die Erweiterung lädt nicht.
  - Prüfung: critical · Test mit einer unvertrauten Erweiterung: bereit, keine Eingabe gelesen, kein Teil geladen · manual
- [ ] Nennt die Zeile Namen von Erweiterungen, wirken Steuer- und Richtungszeichen darin im Terminal nicht.
  - Prüfung: standard · Test mit solchen Zeichen im Namen; entfällt, wenn die Zeile keine Namen nennt · manual

## Comments

- 2026-12-26: Angelegt nach E300 (`e97-serve-meldet`). Im Bereich agenten-zugriff, weil `minimap serve` hier entstanden ist (32, 46, 66); die Vertrauensfrage selbst ist erweiterungen/97. Auf `ready-for-agent`, weil die Entscheidung den Umfang festlegt, wie bei 66.
- 2026-12-26 (Folgerung, nicht eigens gefragt): Meilenstein M3 und dass das Ticket M2 nicht aufhält. Es ist klein und eigenständig wie 66, für das E286 das ausdrücklich sagt, und der Hypothesentest, mit dem M2 endet, ist bestanden (E299).
- 2026-12-26 (nicht entschieden, dem Bau überlassen): der genaue Wortlaut, ob die Zeile Zahl oder Namen nennt und ob sie auf stdout oder stderr steht. Folgerung: Läuft der Kern schon, startet `serve` nichts und sagt die Zeile nicht.
