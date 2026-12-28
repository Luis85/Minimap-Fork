# 17: Eingriffspunkte des Harness als Interzeptoren

**What to build:** Der Harness führt an festen Punkten (vor dem Prompt, bei einer Freigabe, nach einem Turn) eine geordnete Kette von Interzeptoren aus, im Prozess von Minimap.

**Type:** task

**Blocked by:** 10, 16, app-rahmen/118, app-rahmen/119

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 26, 33, 42, 133, 153, 355, 359

**Anforderungen:** A8, A12, A17

Heute hat nur Ollama eine Schrittgrenze (`STEP_LIMIT` in `src/main/adapters/ollama/run.ts`), und native Sessions haben keine Kostengrenze.

## Abnahmekriterien

- [ ] Die Kette läuft in fester Rangfolge: Regeln des Harness, dann der Nutzer, zuletzt das Mini-Brain des eigenen Agenten (E42).
  - Prüfung: standard · Unit-Test der Rangfolge · manual
- [ ] Grenzen je Lauf (Schritte, Zeit, Kosten) sind Einstellungen je Nutzer und je Ordner; es gilt der strengere Wert. Erreicht ein Lauf eine Grenze, endet er mit einem geschlossenen Grund, für jedes Backend. Kann ein Backend eine gesetzte Grenze nicht einhalten, startet der Lauf nicht; der Grund nennt die Grenze (E355).
  - Prüfung: critical · Test je Grenze mit dem Fake-Anbieter; Test mit zwei Werten, der strengere gilt; Test mit einem Backend, das keine Kosten nennt · manual
- [ ] Ohne eigene Grenze des Nutzers endet ein Lauf im Chat nach 24 Stunden, bei jedem Backend gleich; kein Anbieter führt eine zweite Frist (heute 30 Minuten in `src/main/adapters/claude-native/index.ts`). Die Fristen der Einzelläufe bleiben (E394).
  - Prüfung: critical · Test mit gestellter Uhr je Backend; Suche nach weiteren Fristen in den Adaptern
- [ ] Schwärzen: Eine Liste von Mustern wirkt auf alles, was Minimap an das Modell übergibt, und auf Journal und Logs. Die Liste ist eine Einstellung, die Rechte trägt. Sind Muster gesetzt und liest das Programm des Herstellers selbst, sagen Einstellung und Lauf deutlich, dass sie dafür nicht gelten (E359).
  - Prüfung: critical · Test sucht das Muster in Prompt, Journal und Log; Test: Schreiben nur als `owner`; Test des Hinweises je Backend · manual
- [ ] Kein Interzeptor schreibt um, was das Modell gesagt hat; jeder Eingriff steht im Journal.
  - Prüfung: critical · Test: Ausgabe des Modells vor und nach der Kette gleich; Eintrag im Journal · manual
- [ ] Grenzen werden nur enger, ein Stopp wird nur vorgeschlagen (H2, M4).
  - Prüfung: standard · Test mit einer Regel, die eine Grenze weiten will · manual
- [ ] Bei einer Freigabe gilt das bestehende Rechteprofil; nach einem Turn läuft nur die Auswertung. Es gibt an keinem Punkt Code des Nutzers.
  - Prüfung: review · Der Diff führt keine Regel ein, die Code lädt · manual
- [ ] Terminal-Sessions durchlaufen keinen Interzeptor (A8).
  - Prüfung: critical · Test: Start einer Terminal-Session ruft die Kette nicht · manual

## Comments
