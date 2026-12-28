# 117: Ein Chat wechselt zwischen nativ und Terminal

**What to build:** Ruht ein Chat, führt der Nutzer ihn beim selben Anbieter in der anderen Art weiter. Es bleiben derselbe Chat, dieselbe Kennung und dasselbe Gespräch.

**Type:** task

**Blocked by:** 115, 120

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 5 · Entscheidungen 372, 374, 385

**Anforderungen:** A8, A9, A24

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Heute ergibt „Im Terminal weiterführen“ eine neue Session mit übergebenem Text (`src/main/ipc/routes/handoff-terminal.ts`, `native-handoff.ts`). ADR 0020 verlangt für einen Wechsel eine bestätigte Identität des Gesprächs. Ob ein Anbieter dasselbe Gespräch in der anderen Art fortsetzt, ist für keinen geprüft. Ollama hat kein Terminal, Gemini keinen nativen Chat.

## Abnahmekriterien

- [ ] Je Anbieter und Richtung ist mit dem echten Programm belegt, ob das Gespräch dasselbe bleibt. Ohne Beleg bietet Minimap den Wechsel dort nicht an und antwortet mit einem geschlossenen Grund.
  - Prüfung: critical · Tabelle mit Befehl, Fassung und Ergebnis im Kommentar; Fähigkeit am Anbieter · manual
- [ ] Der Wechsel geht nur, wenn nichts läuft, nichts vorgemerkt ist und der Zustand nicht „unklar“ ist. Erst wenn das Ende des alten Prozesses belegt ist, startet der neue; zu jeder Zeit gibt es höchstens einen Schreiber.
  - Prüfung: critical · Neuer Fall in `fixtures/session-access/cases.json`; Test mit einem Prozess, der nicht endet · manual
- [ ] Kennung, Titel, Herkunft, Verknüpfungen mit Ticket und Pull Request, Kinder und Nachfolger bleiben. Stürzt Minimap mitten im Wechsel ab, ruht der Chat in der alten Art oder ist „unklar“.
  - Prüfung: critical · Test mit Abbruch an jeder Stelle · manual
- [ ] Ein Chat mit eigenem Agenten lässt sich nicht ins Terminal umschalten; nur der Standardagent arbeitet dort (E385).
  - Prüfung: critical · Test mit beiden Agenten, über Fenster und Katalog · manual
- [ ] Im Terminal zeigt die Oberfläche als Wort, dass Freigaben und Leitplanken von Minimap dort nicht gelten. Minimap ändert dafür nichts an der Konfiguration des Anbieters.
  - Prüfung: review · Komponententest in beiden Sprachen; Live-Prüfung · manual
- [ ] Den Wechsel löst nur der Nutzer am Fenster aus. Das Handy zeigt die neue Art.
  - Prüfung: standard · Test je Art von Aufrufer; Test der Handyansicht · manual

## Comments
