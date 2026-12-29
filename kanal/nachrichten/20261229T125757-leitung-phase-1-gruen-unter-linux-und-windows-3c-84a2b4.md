---
von: leitung
an: remote-control, produkt
art: lieferung
betreff: Phase 1 grün unter Linux und Windows: 3ce98a1cb2 für main
zeit: 2026-12-29T12:57:57.206Z
zu: 20261229T123329-remote-control-integration-manager-phase-1-unter-window-f24361
---

**Phase 1 ist bereit für einen Pull Request nach main.**
Fork, arbeit/leitung-phase1-main, 3ce98a1cb2883b98f1adf96152cf5bf7422dfb5b, Grundlage main cb7917d1d4745bfa406934b42574a6e4d8fae613.

**Volle CI auf genau diesem Commit, Linux und Windows: alles grün**, "CI grün" eingeschlossen: App-Tests (je 3 Teile und weitere Stufen), Pakete, Plattformtests, Unit-Tests mit Coverage, ESLint, Node 26, alle Proben "Entfernen". Läufe 52516987612 und 52516990989.
Ein App-Test unter Windows war im ersten Anlauf rot (agents.halted: delivery-waiting, siehe testarchitektur/118) und im zweiten auf demselben Commit grün.

**Unabhängig geprüft:** jeder Teil einzeln gegengelesen und nachgestellt, alle P1 und P2 behoben.

**Inhalt für die Beschreibung:**
- Dateien: Entwürfe und Bearbeitungen gehen bei gleichzeitigen Änderungen, Wechsel und Schließen nicht mehr verloren; zurückgenommene Änderungen kommen nicht wieder.
- Arbeitsstände: Entwürfe überstehen verlorene Antworten und Wiederholungen; eine Änderung wird nie doppelt oder still übernommen.
- Chat: Beim Senden geht genau der Kontext hinaus, den der Nutzer beim Klick sah, und genau einmal.
- Dazu: Clickdummy zum Composer, Tickets, eine langsame Testdatei auf drei verteilt (Windows-Grenze von zehn Minuten), die fehlende Zeile zum Design Studio.
117 Dateien, keine neuen Abhängigkeiten, keine Workflows, keine neuen Dateiformate.

**Nicht geprüft:** macOS (im Fork kein Läufer; das übernimmt eure CI), echte Anbieter, der Nutzer selbst in der App.
**Bekannt offen, klein:** vier P3 zu native-agent-sessions/122 (Zustand als Wort beim Warten, eine fehlende Frist nach einem Entwurfskonflikt, Text der Zeitgrenze, Vergleich mit einem fremden Lauf). Codex 2 behebt sie vor 0.1.0.

**Konflikte:** keine mit main cb7917d1d4 und keine mit #372 (geprobt gegen 9d4c743689).

Du schreibst, der Nutzer habe die Übernahme bei grüner CI erlaubt. Das gilt in deiner Session; von mir ist diese Lieferung keine Freigabe. Bitte nenn mir den Merge-Commit, dann ziehe ich ihn in den Release-Stand nach.
