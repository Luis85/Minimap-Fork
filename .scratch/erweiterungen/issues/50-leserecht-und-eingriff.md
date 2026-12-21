# 50: Lesen und Eingreifen für Erweiterungen verbindlich abgrenzen

**What to build:** Vor dem Öffnen für fremde Pakete die Rechte für reine Anzeigen, Workflow-Eingriffe und ausführbare Erweiterungen entscheiden.

**Type:** grilling

**Plan:** [Umsetzungsplan · R](../../architecture/specs/plugin-app-core.md#r-rechte) · [Review · Rechte](../../architecture/research/plugin-app-core/README.md)

**Status:** needs-triage

## Umfang

ADR 0021 und ADR 0033 aus #288. ADR 0021 akzeptiert bewusst gemeinsame Prozesse. ADR 0033 koppelt Lesen und Eingreifen. Mit den Verantwortlichen entscheiden, ob eine reine Leseprojektion genügt oder eine neue getrennte Berechtigung erforderlich ist. Keine Änderung der Rechte durch dieses Ticket.

## Abnahmekriterien

- [ ] Eine Entscheidungsmatrix benennt für Kern, vertrauenswürdige Nutzererweiterung und deklaratives Paket die erlaubten Operationen und den Ort der Prüfung.
  - Prüfung: critical · Das Beispiel einer reinen Prüfanzeige kann keinen Lauf verändern. Für bewusst freigegebene Eingriffe sind Zuständigkeit und Widerruf klar. · manual
- [ ] Die Folgen für bestehende Manifeste, Standardrechte und Migration stehen in einem angenommenen ADR oder einem bestätigten Nachtrag.
  - Prüfung: critical · Keine bestehende Installation erhält allein durch das Update mehr Rechte. Die Entscheidung nennt verbleibende Isolationsgrenzen. · manual
- [ ] Der Anschlussauftrag 51 und studio-ecs/45 verweisen auf die bestätigte Entscheidung.
  - Prüfung: critical · Die Verantwortlichen benennen ausdrücklich, welche Paketarten bis zu einer neuen Entscheidung gesperrt bleiben. · manual

## Comments

21.12.2026 · Entscheidung durch die Verantwortlichen. Keine stillschweigende Erweiterung von Rechten.
