---
stage: build
---

# 60: Laufkennungen nach Ereignistyp auswerten

**What to build:** Das Feld run einer eigenen Nutzlast wird pauschal als Workflow-Laufkennung interpretiert.

**Type:** bug

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · A5](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 59

**Status:** ready-for-agent

## Was passiert

Das Feld run einer eigenen Nutzlast wird pauschal als Workflow-Laufkennung interpretiert.

## Erwartet

Ein erlaubtes eigenes Ereignis mit run gleich finished ist für die passende eigene Umgebung weiterhin gültig.

## Umfang

PR #288, zuletzt 11c648cd7. In src/main/workflows/triggers/events.ts die Zuordnung für eventLineage und ownRun an die tatsächlichen Katalogtypen mit Laufbezug binden. Die Projektprüfung aus workflows/59 und die Zyklusprüfung bleiben erhalten.

## Abnahmekriterien

- [ ] Ein erlaubtes eigenes Ereignis mit run gleich finished ist für die passende eigene Umgebung weiterhin gültig.
  - Prüfung: review · Der Startkandidat und die Warteprüfung verwerfen den Textwert nicht als fremden Lauf. · manual
- [ ] Ein echtes Workflow-Ereignis mit fremder oder unbekannter Laufkennung löst keine Wirkung aus.
  - Prüfung: review · Kontrollfälle für lokalen Lauf, fremden Lauf und eine Workflow-Meldung ohne Laufbezug unterscheiden die drei Fälle. · manual
- [ ] Die einzige Zuordnungsregel wird von Start und Warten gemeinsam verwendet.
  - Prüfung: review · Ein tabellengetriebener Test vergleicht beide Wege einschließlich Git-Herkunft und Selbstbezug. · manual

## Comments

21.12.2026 · 31e6763c9 · Ein beliebiges Feld run einer Erweiterung ist keine Laufkennung. Nur die im Katalog festgelegten Laufereignisse werden zugeordnet. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
