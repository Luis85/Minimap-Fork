# 38: Ströme als Operationsart im Katalog

**What to build:** Der Katalog bekommt neben dem Aufruf mit Ergebnis eine zweite Art, den Strom: Ein Eintrag mit dieser Art liefert eine Momentaufnahme mit Folgenummer und danach Änderungen, über die lokale Tür, die CLI und das Fenster.

**Type:** task

**Blocked by:** 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 76, 104, 107

**Anforderungen:** A2, A5

Baut auf PR #351 auf (Operationen aus Plugins, agenten-zugriff/24). Vorbild ist Konzept 2 aus dem App-Server von Codex im Plan („Ströme mit Wiedergabe“). Geteilte Datei mit 40: `src/shared/agent-api/define-operation.ts`; die beiden Tickets laufen nacheinander.

## Abnahmekriterien

- [ ] `defineOperation` nimmt die Art „Strom“ mit je einem Schema für Momentaufnahme und Änderung; ein Strom ohne beide Schemas lässt der Typ nicht zu.
  - Prüfung: standard · Unit-Test und Typtest in `tests/unit/shared/agent-api/` · manual
- [ ] Ein Aufrufer an der lokalen Tür abonniert einen Strom, bekommt zuerst die Momentaufnahme mit `seq` und dann die Änderungen in Folge. Nach dem Abbestellen oder dem Ende der Verbindung hält der Kern keinen Abonnenten mehr.
  - Prüfung: standard · Test mit einem Strom aus `tests/fakes/`: Zahl der Abonnenten ist nach dem Trennen 0 · manual
- [ ] Wer zu weit zurückliegt, bekommt `missed` und eine neue Momentaufnahme, nie eine Lücke ohne Zeichen.
  - Prüfung: review · Test mit überlaufendem Puffer · manual
- [ ] Das Tor prüft Aufrufer und Stufe beim Abonnieren und beendet den Strom mit einem geschlossenen Grund, wenn die Erteilung endet.
  - Prüfung: critical · Test: Erteilung mit Frist läuft ab, der Strom endet, kein weiteres Element kommt an · manual
- [ ] Die CLI gibt einen Strom mit `--json` zeilenweise aus und endet bei Strg+C mit Exitcode 0. MCP bietet einen Strom nicht als Werkzeug an.
  - Prüfung: standard · Test des CLI-Gesichts; `tools/list` enthält keinen Strom · manual

## Comments
