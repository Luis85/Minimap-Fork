# 93: Terminals für Kern-Erweiterungen: Prozessbäume lesen, einen Auftrag nur für den Menschen tippen

**What to build:** Zwei Wege in die Terminals, die Kern-Erweiterungen heute über `core.terminals` nehmen, werden Operationen des Session-Kerns: Der Systemmonitor liest Prozessbäume und Ort der Terminals, das Studio tippt den Verweis auf einen Auftrag in die Eingabe einer laufenden Session.

**Type:** task

**Blocked by:** 69, 77, agenten-zugriff/44, agenten-zugriff/48

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 92, 117, 127, 161, 194

**Anforderungen:** A10, A24

Lücke L3 in Abschnitt 9 und Abschnitt 10 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Belege am Code: `processTrees` in `src/main/system-monitor/measure.ts:18-27`, `terminalForInput`, `beginPrompt` und `endPrompt` in `src/main/ipc/plugins/design-studio/studio-handoffs.ts:116-119`, das Tippen in `src/main/studio/handoff-queue.ts:168-178`. Kein Eintrag des Fenstervertrags: Die 17 Einträge von Terminal und Shell bleiben beim Fenster (E117). Offene Frage (Frage 6 der Einordnung): Mit `sessions.typePrompt` bekommt der Katalog die erste Operation, die in ein Terminal schreibt. E92 erlaubt das dem Fenster und einem Gerät mit `control`, ADR `0034` verbietet es Agenten. Empfehlung: zulassen, mit dem Merkmal „nur der Mensch“; sonst bleibt das Zustellen ganz beim Fenster, und der Takt des Studios im Hauptprozess entfällt. Es brauchen sie erweiterungen/78 und design-studio/39.

## Abnahmekriterien

- [ ] `sessions.processes` liefert als lesender Strom je Terminal Art, Beschriftung, Prozessbaum und die Seite, der es gehört; Stufe `see`.
  - Prüfung: standard · Test mit zwei Terminals in zwei Fenstern · manual
- [ ] `sessions.typePrompt` tippt einen Text in die Eingabe einer laufenden Terminal-Session und schließt mit Enter ab. Sie trägt das Merkmal „nur der Mensch“: Das Tor nimmt sie nur von `owner` und einem Gerät mit `control` an (E92).
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Tippsperre gilt: Tippt ein anderer, ändert sich die Eingabe oder ist die Session nicht frei, antwortet die Operation mit einem geschlossenen Grund und tippt nichts (A24).
  - Prüfung: critical · Test der Tippsperre · manual
- [ ] Ein eingereihter Aufruf mit dem gespeicherten Aufrufer `owner` wird auch nach einem Neustart angenommen (E161).
  - Prüfung: critical · Test vor und nach dem Neustart · manual

## Comments
