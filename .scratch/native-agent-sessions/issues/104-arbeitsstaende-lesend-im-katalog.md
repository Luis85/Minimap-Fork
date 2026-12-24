# 104: Arbeitsstände lesend im Katalog

**What to build:** Jede Fähigkeit des Bereichs Arbeitsstände, die die Einordnung als lesend führt, ist eine Operation des Katalogs, gerufen von Fenster, CLI und MCP über denselben Handler.

**Type:** task

**Blocked by:** 103, agenten-zugriff/38, agenten-zugriff/43, workflow-board/68

**Status:** needs-info — wartet auf die Einordnung (103)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 107, 97

**Anforderungen:** A2, A4, A5

## Abnahmekriterien

- [ ] Jede als lesend eingeordnete Fähigkeit ist eine Operation; die Route des Fensters zeigt auf denselben Handler.
  - Prüfung: standard · Test je Operation: ein Handler, zwei Wege, gleiche Antwort · manual
- [ ] Jede Operation läuft ohne Fenster, nimmt den Ordner vom Aufrufer und liefert nur Daten aus diesem Ordner.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme.
  - Prüfung: standard · Test je betroffener Operation · manual
- [ ] Arbeitsstände mit ihren Sessions, Dateien und Verweisen sind lesbar.
  - Prüfung: standard · Test gegen einen Arbeitsstand unter `fixtures/` · manual
- [ ] Der Abschnitt „Ziel“ des Plans führt den Bereich danach als „im Katalog, lesend“.
  - Prüfung: review · Zeile im Plan · manual

## Comments
