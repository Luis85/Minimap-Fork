# 32: Kommentare im Kopf einer PR-Akte gehen beim Speichern verloren

**What to build:** Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein YAML-Kommentar (`# …`), ist er nach dem nächsten Speichern weg, in Minimap wie mit `pr-record.mjs`. Beide melden Erfolg und erwähnen den Verlust nicht.

**Type:** bug

**Status:** needs-triage

## Was passiert

Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein YAML-Kommentar (`# …`), ist er nach dem nächsten Speichern weg, in Minimap wie mit `pr-record.mjs`. Beide melden Erfolg und erwähnen den Verlust nicht.

Es trifft jeden Schritt, der den Kopf schreibt: in Minimap Stufenwechsel, Bearbeiten, Blocker, Basis, Arbeitsstand, Übernehmen der Beschreibung von der Plattform, Veröffentlichen, Koppeln und Lösen sowie auf Azure DevOps das Mergen und der Abgleich, der einen Merge nachträgt; im Skript `--set`, `--sync`, der Aufruf mit PR ohne Schalter, `--triage` und `--migrate`. In den 65 Akten in `main` steht heute kein solcher Kommentar; er entsteht von Hand oder durch einen Agenten, etwa als Hinweis neben einem Blocker.

Ursache: Beide lesen den Kopf mit `parse` als einfache Werte und bauen ihn aus ihnen neu auf (`parseRecord` und `writeRecord` in `src/main/pull-requests/records.ts`, `parseRecord`, `yaml` und `replaceFrontmatter` in `scripts/lib/pr-record.mjs`). Kommentare gehören nicht zu den Werten.

## Was passieren sollte

Ein Kommentar im Kopf bleibt bei seinem Feld stehen. Weg ist er nur, wenn der Schritt das Feld oder den Eintrag entfernt, zu dem er gehört.

## Schritte zum Nachstellen

1. In einer gültigen Akte `.minimap/pull-requests/pr-x-1234567.md` unter `schema_version: 3` die Zeile `# Hinweis` einfügen und hinter den Titel `# am Titel` schreiben.
2. `node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --stage design --dir <ordner>` ausführen: Beide Kommentare fehlen, das Skript endet mit 0.
3. Mit einer frischen Kopie im geöffneten Ordner in Minimap die Stufe ändern: ebenso.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Je ein Test über das echte Skript und über `scan` und `persist` mit echter Datei · manual
- [ ] Nach jedem Schritt, der eine vorhandene Akte schreibt, steht jeder Kommentar im Kopf unverändert bei demselben Feld oder Listeneintrag: in Minimap Stufe, Titel und Text, Blocker, Basis, Arbeitsstand, Übernehmen der Beschreibung von der Plattform, Veröffentlichen, Koppeln, Lösen, Merge auf Azure DevOps und der Abgleich, der dort einen Merge nachträgt (`recordMerges`), im Skript `--set` mit jedem seiner Schalter, `--sync`, der Aufruf mit PR ohne Schalter, `--triage` und `--migrate`.
  - Prüfung: review · Test je Schritt mit einer Akte, die Kommentare an jeder Stelle trägt: vor dem ersten und nach dem letzten Feld, über und hinter einem Feld, in `claim`, `github` und `azure_devops`, in Listen, in einer Folge von Zeilen; auch am Feld, das der Schritt ändert · manual
- [ ] Entfernt ein Schritt ein Feld oder einen Eintrag, etwa einen gelösten Blocker, verschwinden nur dessen Kommentare; alle anderen bleiben.
  - Prüfung: standard · Einer von drei kommentierten Blockern gelöst, dazu das Verknüpfen mit GitHub, das die oberste Zuweisung entfernt · manual
- [ ] Die Werte der Akte sind nach jedem Schritt dieselben wie ohne Kommentare, und wiederholtes Speichern vermehrt oder verschiebt keinen Kommentar.
  - Prüfung: standard · Dieselbe Akte mit und ohne Kommentare durch jeden Schritt geführt und die gelesenen Werte verglichen; zweimal gespeichert · manual
- [ ] `#` in einem Text in Anführungszeichen oder in einem mehrzeiligen Wert bleibt Teil des Werts.
  - Prüfung: standard · Titel, Grund eines Blockers und mehrzeiliger Wert mit `#`, durch App und Skript gelesen und geschrieben · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` auf PR #369), dort Befund M2-35 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Im Umbau (PR #369) ist die Behebung unter dieser Kennung vorgesehen und stand am 25.12.2026 dort noch auf „offen“; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt: Mit Kommentaren unter `schema_version`, hinter dem Titel und in `claim` blieb nach `--set`, `--sync` und `--migrate` keiner übrig, nach `--triage` ging der eine eingefügte verloren, jeweils mit Exit 0. In Minimap (über `createPullRequests` mit echter Datei) fehlte der Kommentar nach Stufenwechsel, Bearbeiten, Ändern der Blocker und Zuordnen eines Arbeitsstands. Bei der Prüfung des Tickets ebenso nachgestellt: neue Basis, Übernehmen der Beschreibung und der nachgetragene Merge auf Azure DevOps. Veröffentlichen, Koppeln, Lösen und Mergen sind nur gelesen: Sie speichern über dasselbe `saveRecord`. Die 65 Akten in `main` nach Kommentaren im Kopf durchsucht: keiner.

25.12.2026 · Gehört zu Ticket 27 (Felder gehen verloren) und 29 (fehlerhafter Kopf): Alle drei berühren dieselben Funktionen zum Lesen und Schreiben des Kopfs. Wer eines baut, prüft die Kriterien der anderen mit.
