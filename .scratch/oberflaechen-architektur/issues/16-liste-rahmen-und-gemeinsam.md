# 16: Die Liste für Rahmen und gemeinsam

**What to build:** Eine gepflegte Liste ordnet Stores, Composables und die Dateien in `components/dialogs/` den Klassen Rahmen und gemeinsam zu; was nicht gelistet ist, gilt als Bereich.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 6, 9, 20, 27, 39, 57

**Anforderungen:** A13

Grundlage: [Zuordnung](../research/zuordnung-stores-composables.md) mit Nachtrag zu Entscheidung 57; die Nachzählung nennt 7 Stores und 13 Composables, die dort noch fehlen.

## Abnahmekriterien

- [ ] Eine Datei im Repo (Ort nach `docs/architecture.md`, „welches Werkzeug prüft welche Regel“) listet jede Datei aus `stores/`, `composables/` und `components/dialogs/`, die Rahmen oder gemeinsam ist, mit ihrer Klasse; die zwölf Fälle aus Entscheidung 57 und die 10 app-weiten Dialoge stehen darin wie entschieden.
  - Prüfung: standard · Liste gegen Entscheidungen 27 und 57 abgeglichen · manual
- [ ] Ein Test scheitert, wenn eine gelistete Datei fehlt, wenn eine als „gemeinsam“ gelistete Datei einen Bereich importiert, oder wenn der Rahmen einen Store oder ein Composable importiert, das weder gelistet noch auf der Erlaubnisliste steht.
  - Prüfung: standard · Unit-Test unter `tests/lint/` oder `tests/unit/scripts/`, rot bei jedem der drei Fälle · test
- [ ] Die 7 Stores und 13 Composables ohne Klasse aus der Nachzählung haben eine; wo das Kriterium aus Entscheidung 39 nicht entscheidet, steht der Fall als Frage im Kommentar und nicht geraten in der Liste.
  - Prüfung: review · Kommentar nennt jede der 20 Dateien mit Klasse oder Frage · manual
- [ ] `docs/architecture.md` nennt die Liste, ihr Kriterium und das Werkzeug, das sie prüft.
  - Prüfung: standard · Abschnitt gegen A13 abgeglichen · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
