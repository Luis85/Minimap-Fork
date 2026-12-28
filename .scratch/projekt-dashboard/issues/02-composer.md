# 02: Neue Session im Composer vorbereiten und starten

**What to build:** Den Composer des Entwurfs mit der bestehenden Sessionlogik verbinden.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Composer unterstützt Auftrag, verfügbare native Anbieter und Arbeitsordner. Entwürfe bleiben im Fenster je Projekt erhalten.
- [ ] Strg oder Cmd + Enter und die Schaltfläche lösen genau einen Start aus. Enter allein macht einen Zeilenumbruch. Leertext startet nichts.
- [ ] Bestehende Berechtigungsprüfungen bleiben wirksam. Fehler oder erforderliche Angaben lassen den Auftrag bearbeitbar. DE und EN sowie Tests liegen vor.

## Comments

- [Entwurf](../prototype/startseite/README.md) und [Entscheidungen](../spec.md#entscheidungen).

27.12.2026 · Mit dem Plan aus #60 ins Backlog übernommen, vorher `ready-for-agent`. Auf dem Branch `worktree-projekt-dashboard` gibt es dazu schon Code; ob er übertragen oder neu gebaut wird, ist offen ([spec.md](../spec.md), „Stand“).
