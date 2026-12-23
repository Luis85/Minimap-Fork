---
stage: build
---
# 07: Anmelden und Abmelden im Terminal

**What to build:** „Anmelden …“ und „Abmelden …“ öffnen ein Minimap-Terminal mit dem Befehl der CLI im Ordner des Kontos und lesen danach den Zustand neu.

**Type:** task

**Blocked by:** 04, 06

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q6, Q17, Q18, D9, D11 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Das Terminal läuft mit `CLAUDE_CONFIG_DIR` des Kontos und startet den Anmelde- bzw. Abmeldebefehl, den die installierte CLI laut `--help` anbietet, ohne feste Version (Q17). Fehlt der Befehl, ist der Knopf gesperrt und nennt den Grund (D11).
  - Prüfung: review · Test der Befehlserkennung mit Fake-Hilfe · manual
- [ ] Bietet die CLI neben dem Abo eine Anmeldung über die Console an, kann der Nutzer beides wählen (D14).
  - Prüfung: standard · Test mit Fake-Hilfe mit und ohne `--console` · studio
- [ ] Solange eine Session des Kontos läuft, lehnt Minimap das Abmelden mit Grund ab (D9).
  - Prüfung: review · Test mit laufender Session · manual
- [ ] Endet das Terminal, liest Minimap `claude auth status` und zeigt den neuen Kontozustand. Ist die Kennung neu, wird sie gespeichert. Gehört sie schon zu einem anderen Konto, wird der Zustand `duplicate`.
  - Prüfung: standard · Test mit Fake-Status · manual
- [ ] Minimap liest, kopiert oder protokolliert keine Ausgabe mit Anmeldedaten. Die Terminalausgabe landet nicht im Diagnoseprotokoll.
  - Prüfung: critical · Review des Ablaufs und der Protokolle · manual

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).

2026-12-23: Gebaut in Welle 5, Prüfung am Ende. Commits `53da49505`, `27210c23c`, `213c809d5`, `7661c22b1`. „Abmelden …“ läuft auf Klick ohne eigene Rückfrage und ist bei laufenden Sessions des Kontos gesperrt. Offen für 13: eine echte Anmeldung mit Browserlink und eingefügtem Code im Terminal der App. Grenze: Eine Session, die zwischen der Prüfung und dem Befehl beginnt, hält das Abmelden nicht auf.
