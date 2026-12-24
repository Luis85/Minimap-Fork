# 18: Die Liste der Importeure der Rahmen-Stores

**What to build:** Für den Store `view` und jeden weiteren Store, den Ticket 16 als Rahmen führt, steht fest, welche Dateien außerhalb des Rahmens ihn heute importieren.

**Type:** task

**Blocked by:** 16

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 17, 31, 53

**Anforderungen:** A17

## Abnahmekriterien

- [ ] Die Listen liegen je Bereich der importierenden Dateien in einer eigenen Datei, ein Eintrag je Zeile: Umzüge verschiedener Bereiche ändern so nie dieselbe Datei.
  - Prüfung: standard · Ein Bereich, eine Datei; der Test liest alle Dateien des Ordners · test
- [ ] Je Rahmen-Store gibt es eine Liste der Dateien außerhalb des Rahmens, die ihn importieren (Store `view`: 142 Dateien unter `src` nach der Nachzählung).
  - Prüfung: standard · Zählung im Kommentar stimmt mit der Liste · manual
- [ ] Ein Test scheitert, wenn eine Liste einen Eintrag führt, dessen Import es nicht mehr gibt. Neue Importe meldet er in Stufe 0 nur; scharf stellt ihn Ticket 25.
  - Prüfung: standard · Unit-Test, rot bei verwaistem Eintrag · test
- [ ] Der Ausgangswert je Store steht im Plan unter „Ziel“.
  - Prüfung: standard · Zeile der Ziel-Tabelle nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
