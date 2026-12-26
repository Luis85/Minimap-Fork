# 11: Minimap schreibt das Projekt-Kit auf Klick ins Projekt

**What to build:** Das Fenster bietet an, das Projekt-Kit in den Projektordner zu schreiben oder zu aktualisieren, nach einem Diff und nie von selbst.

**Type:** task

**Blocked by:** 17, agenten-zugriff/44

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 63, 94, 141

**Anforderungen:** A13, A23

ADR `0055`. Zustände und Marker wie bei den Skill-Ordnern (`src/shared/workflows/skill/install.ts`).

## Abnahmekriterien

- [ ] Minimap schreibt `.minimap/kit.mjs` nur auf Klick und zeigt vorher den Diff; die Oberfläche kennt die vier Zustände nicht eingerichtet, aktuell, veraltet und abweichend, als Wort.
  - Prüfung: critical · Komponententest; Test: ohne Klick bleibt der Ordner unverändert · manual
- [ ] Eine abweichende Datei überschreibt Minimap nie still; „Entfernen“ löscht nur eine Datei mit dem Marker des Kits.
  - Prüfung: critical · Test mit einer von Hand geänderten Datei · manual
- [ ] Minimap führt ein Kit aus einem Projekt nie aus (E94).
  - Prüfung: critical · Grenztest: kein Modul startet die Datei · manual
- [ ] Das Schreiben ist eine Operation mit dem Merkmal „nur der Mensch“.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Dokumentation sagt, dass die Datei in einem fremden Klon fremder Code ist, und nennt die Formate der Projektdateien; `docs/architecture.md` ist nachgeführt.
  - Prüfung: standard · Abschnitt unter `docs/` · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/`, kein Hinweissatz.
  - Prüfung: review · Live-Prüfung in beiden Sprachen · manual

## Comments

- 2026-12-25 (REL-15): Der Abschnitt unter `docs/` ist angelegt ([projekt-kit.md](../../../docs/projekt-kit.md)): Kopieren von Hand, Beispielaufrufe, der Hinweis auf fremden Code. Für das fünfte Kriterium fehlen dort noch der Weg über den Klick und die Formate der Projektdateien.
- 2026-12-26: Umgesetzt. Ort: „Projekt einrichten …“, Abschnitt „Projekt-Kit“, auch bei einem schon eingerichteten Ordner. Operationen: `project-kit.status` (Stufe Sehen), `project-kit.preview`, `project-kit.write` und `project-kit.remove` (nur der Mensch). Damit der Diff einer Datei mit 18 680 Zeilen brauchbar ist, teilt `lineDiff` eine lange Mitte an eindeutigen Zeilen, und der gefaltete Diff klappt einen Lauf von über 1 000 geänderten Zeilen ein („17680 geänderte Zeilen“, auf Klick ganz zu sehen).
- 2026-12-26, Frage 1: Wie heißt ein unverändertes Kit mit **höherer** Fassung als die der App? Plan und Ticket kennen nur vier Zustände. Gebaut ist die Empfehlung: „abweichend · neuer als dieses Minimap“. „Ersetzen …“ fragt dann wie bei einer Änderung von Hand, denn es wäre ein Schritt zurück; „veraltet“ mit „Aktualisieren …“ wäre falsch.
- 2026-12-26, Frage 2: Darf „Ersetzen …“ eine Datei **ohne** Marker überschreiben? Gebaut ist die Empfehlung: ja, aber nur nach dem Diff und mit „Ersetzen“ als gefährlicher Aktion; „Entfernen“ gibt es dort nie. Bei Skill-Ordnern (ADR 0035) schreibt Minimap einen fremden Ordner gar nicht. Ein Verweis oder etwas Unlesbares bleibt auch hier unberührt.
- 2026-12-26, Frage 3: Gilt die Regel des Ordners für „Projekt einrichten“ (`policy.setup`: Vertrauen, „nur lesen“, brauchbares Git) auch für das Kit? Gebaut ist die Empfehlung: ja, dieselbe Regel für dieselbe Stelle. Folge: Mit fehlendem oder zu altem Git steht „Nicht geändert: nicht erlaubt“ da, obwohl das Kit selbst kein Git braucht.
- 2026-12-26: Die Live-Prüfung lief unter Linux mit einem Git, das sich als 2.47 ausgibt (hier liegt 2.43), und ohne Sandbox von Chromium (root im Container). Nicht geprüft: Windows, macOS und die gepackte App (Vorlage aus `app.asar`).
