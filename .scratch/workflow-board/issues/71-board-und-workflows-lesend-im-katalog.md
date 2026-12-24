# 71: Board und Workflows lesend im Katalog

**What to build:** Jede Fähigkeit des Bereichs Board und Workflows, die die Einordnung als lesend führt, ist eine Operation des Katalogs, gerufen von Fenster, CLI und MCP über denselben Handler.

**Type:** task

**Blocked by:** 70, agenten-zugriff/38, agenten-zugriff/43, 67

**Status:** needs-info — wartet auf die Einordnung (70)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76

**Anforderungen:** A2, A4, A5

## Abnahmekriterien

- [ ] Jede als lesend eingeordnete Fähigkeit ist eine Operation; die Route des Fensters zeigt auf denselben Handler.
  - Prüfung: standard · Test je Operation: ein Handler, zwei Wege, gleiche Antwort · manual
- [ ] Jede Operation läuft ohne Fenster, nimmt den Ordner vom Aufrufer und liefert nur Daten aus diesem Ordner.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme.
  - Prüfung: standard · Test je betroffener Operation · manual
- [ ] Features, Epics, Tickets mit Kriterien und Blockern und die Projektkarte sind lesbar; das Board gibt es dazu als Strom.
  - Prüfung: standard · Test gegen ein Projekt unter `fixtures/` · manual
- [ ] Der Abschnitt „Ziel“ des Plans führt den Bereich danach als „im Katalog, lesend“.
  - Prüfung: review · Zeile im Plan · manual

## Comments
