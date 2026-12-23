# 104: Suite Bereit läuft nur unter Linux

**What to build:** Ein bereiter PR fährt alles unter Linux; Windows und macOS starten nur bei passenden Pfaden und dann nur mit Plattform-Suite, PTY und Paket.

**Type:** task

**Blocked by:** 99, 103

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md) · Entscheidungen 1, 7, 8

**Anforderungen:** A1, A2, A4, A5

`pakete.yml` ruft `checks.yml` vor einem Release je System auf. Dort laufen weiter die vollen Unit-Tests unter Windows und macOS.

## Abnahmekriterien

- [ ] Ein bereiter PR ohne passende Pfade startet keinen Job unter Windows oder macOS
  - Prüfung: standard · `ci-workflows`-Test · manual
- [ ] Eine Änderung an `package-lock.json`, `scripts/package/`, `native/` oder am Terminal-Adapter startet Plattform-Suite, PTY und Paket auf beiden Systemen
  - Prüfung: standard · Test von `ci-umfang` · manual
- [ ] Der Weg vor einem Release fährt unter Windows und macOS dieselben Tests wie heute
  - Prüfung: critical · Vergleich der Jobs mit `teil: windows` und `teil: macos` · manual
- [ ] Die Probe „Entfernen“ läuft im PR nur bei Änderungen an der Liste der Kern-Erweiterungen, ihrer Dateiliste oder dem Skript
  - Prüfung: standard · Test von `probeScope` · manual
- [ ] Drei bereite PRs ohne passende Pfade kosten je Push rund 65 Runner-Minuten
  - Prüfung: standard · drei Lauf-IDs · manual

## Comments
