---
stage: build
---

# 06: Laufzeiten erfassen und abgleichen

**What to build:** Ein Inventar ordnet Anbieter, Ausführungen und Host-Prozesse ihren Eigentümern zu. Die Laufzeit meldet Start, Ende und Geltungsbereich mit stabiler Instanzkennung.

**Type:** task

**Plan:** [Entscheidungen D8, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03

**Status:** ready-for-agent

## Umsetzungsschnitt

In src/main/app/compose.ts und den Eigentümern von Sessions, Terminal und Workflow den Lebenszyklus an der Quelle beobachten. Die gemeinsamen Eintrittsstellen instrumentieren, ohne Anbieter intern umzubauen. Eine Instanz pro Start, Ende genau einmal, unbekannt bei Verbindungsverlust. Kein Polling von Prozesslisten.

## Abnahmekriterien

- [ ] Claude Code, Codex, Gemini, lokale Anbieter, Terminal, Workflow und Erweiterungs-Host sind je nach Installation auffindbar. Ein fehlender Anbieter steht als nicht verfügbar da.
  - Prüfung: standard · Das Inventar unterscheidet nicht installiert und beendet · manual
- [ ] Ein Codefund allein gilt nie als laufende Instanz. Ein unerwartetes Ende wechselt auf unbekannt und wird beim nächsten Abgleich korrigiert.
  - Prüfung: standard · Nach Hostabbruch wird kein veralteter Aktivstatus gezeigt · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zwei Testanbieter starten und beenden, Hostabbruch simulieren und Inventar nach Neustart vergleichen · manual

## Comments

21.12.2026 · [CI nach Übernahme von #300](https://github.com/MichaelKayos/Minimap/actions/runs/50823478933) auf ac64c14f4 grün. Lokal 264 gezielte Tests und die Typprüfung für den Hauptprozess bestanden. Im früheren Windows-Gesamtlauf auf bbfb54ed5 meldete der Testschritt „6 failed | 2368 passed“. Der MCP-Client scheiterte beim Sammeln mit „EPERM: operation not permitted, symlink“. Die Unix-Vorbereitung läuft jetzt im Hook der zugehörigen Gruppe. Auf Windows acht bestanden, zwei Unix-Fälle wie vorgesehen übersprungen. Vier weitere Dateien bestanden bei der Wiederholung. EnvironmentView.narrow.test.ts meldete bei loadInbox erneut „Hook timed out in 10000ms“. Die reguläre Typprüfung bestand nach Erneuerung des lokalen Vue-Caches. Die Zeitgrenzen blieben unverändert.

21.12.2026 · [Inventar im Hauptprozess](../../../src/main/studio/runtime-inventory.ts) mit interner Lesesicht. Tests mit zwei Anbietern, Hostverlust, frühem PTY-Ende, Wechsel über eine unbekannte Umgebung und Neustart bestanden. Beim Wiederaufnehmen eines unbekannten Workflows bleibt die Umgebung ungeklärt, bis ein belegter Start vorliegt. Das Inventar ist flüchtig. Es stellt keinen IPC-Zugang und keine Oberfläche bereit.

21.12.2026 · [Erster Integrationslauf](https://github.com/MichaelKayos/Minimap/actions/runs/50808181502) mit „FAIL lint tests/lint/zustandsquellen.test.ts“ und „963077 Bytes laden vor dem ersten Bild, erlaubt sind 962060“. Die Liste dokumentiert jetzt die zwei Abschlussmengen der Diagnose. [Zweiter Lauf](https://github.com/MichaelKayos/Minimap/actions/runs/50810594765) mit unveränderter Budgetüberschreitung sowie „File has too many lines“ für compose.ts (406) und terminals.shell.test.ts (462). Nach Auslagern der Filtertexte in den nachgeladenen Verlauf lokal 961785 Byte. Zusammenbau und Terminaltest aufgeteilt. Die lokale Vue-Prüfung des Integrationsstands meldete „RangeError: Maximum call stack size exceeded“, der Nachlauf mit frischem Cache und größerem Stack bestand.

21.12.2026 · Übergabe an den Autopilot. Registrierung je Start mit Testanbietern.
