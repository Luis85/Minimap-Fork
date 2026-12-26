# 66: `minimap serve` sagt, warum es unter Linux nicht als root startet

**What to build:** Startet jemand unter Linux `minimap serve` als root, lehnt der Befehl mit einem eigenen Grund ab und sagt, dass man Minimap als gewöhnlicher Nutzer startet. Heute endet er mit „Kern nicht gestartet“ und einer englischen Zeile von Chromium.

**Type:** task

**Blocked by:** 36

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 17, 286

**Anforderungen:** A1

Meilenstein M3; das Ticket hält M2 nicht auf (E286). Als root ginge es nur ohne die Sandbox von Chromium: Jede geöffnete Seite liefe dann mit vollen Rechten auf dem Rechner. Gemessen in [36](36-linux-ohne-anzeige.md): `minimap serve` endet als root mit `start-failed` und „Running as root without --no-sandbox is not supported“.

Stellen, Stand `pr-369/agenten-zugriff-33`: `runServe` in `src/main/app/minimap-serve.ts`, die geschlossene Menge `ServeReason` in `src/shared/agent-api/own-commands.ts`, die Wörter unter `agentCli.reasons` in `src/shared/i18n/de/agent-cli.ts` und `en/agent-cli.ts`. `minimap autopilot` geht heute einen eigenen Weg; startet es den Kern wie `serve`, gilt der Grund auch dort; das ist ein Kriterium von always-on-agents/30.

## Abnahmekriterien

- [ ] Als root unter Linux startet `minimap serve` kein Programm und legt nichts an, weder Profil noch Datei der Tür. Der Befehl endet mit einem eigenen geschlossenen Grund und dem Exitcode, den die übrigen Gründe eines gescheiterten Starts haben. Die Ausgabe sagt in beiden Sprachen, dass man Minimap als gewöhnlicher Nutzer startet.
  - Prüfung: critical · Test mit root als eingesetzter Angabe: kein Start, Grund, Exitcode und Wortlaut; ein Lauf am gebauten Paket als root unter Linux · manual
- [x] Nichts hebt die Ablehnung auf: Minimap setzt nie `--no-sandbox`, und eine Umgebungsvariable wie `ELECTRON_DISABLE_SANDBOX` ändert die Antwort nicht. Tests, die `serve` als echten Prozess starten, laufen als gewöhnlicher Nutzer; als root überspringen sie sich und nennen den Grund.
  - Prüfung: critical · Test mit gesetzter Variable; Durchsicht der Schalter des Starts · manual
  - Beleg: test · minimap-serve.test.ts mit ELECTRON_DISABLE_SANDBOX und Prüfung des Startwegs, echte Starts als root ausgenommen · 7e698d6d4b
- [x] Als gewöhnlicher Nutzer und unter Windows und macOS ändert sich nichts. Scheitert der Start aus einem anderen Grund, bleibt es bei `start-failed` mit den Fehlerzeilen.
  - Prüfung: standard · Bestehende Tests zu `serve` laufen unverändert; Test je System · manual
  - Beleg: test · minimap-serve.test.ts, 30 Fälle einschließlich Systemen, Nutzerkennung und start-failed grün · 7e698d6d4b
- [x] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` und der Abschnitt „Zielarchitektur“ in `docs/architecture.md` sagen, dass der Kern ohne Fenster unter Linux nicht als root läuft, und warum.
  - Prüfung: review · Nachtrag im ADR und Absatz im Diff · manual
  - Beleg: commit · ADR 0059 und Zielarchitektur nennen Sandbox und Ablehnung · 7e698d6d4b

## Comments

- 2026-12-25: Angelegt nach der Entscheidung des Nutzers (`serve-als-root`, E286). Blockiert von 36, weil dessen Messung und Lauf im Paketjob die Grundlage sind.

- 2026-12-26 · Paket 01. `linux-root` vor Ordnerprüfung und Türzugriff, Exitcode 1, beide Sprachen geprüft. Offen ist der Paketlauf als root auf Linux. Bitte dort den normalen CLI-Aufruf mit leerem Profil prüfen und danach sicherstellen, dass kein Profil entstand.
