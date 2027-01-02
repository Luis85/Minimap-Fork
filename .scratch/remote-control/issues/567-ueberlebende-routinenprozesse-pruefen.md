# 567: Überlebende Routinenprozesse nach einem App-Absturz prüfen

**What to build:** Klären, ob nach einem harten Ende von Minimap eine schreibende Routine weiterarbeiten kann. Bei einem noch laufenden Schreiber muss die App vor einem konkurrierenden Start den bisherigen Besitzer erkennen.

**Type:** research

**Status:** needs-triage

## Abnahmekriterien

- [ ] Mit einem lokalen Testanbieter eine schreibende Routine und einen Kindprozess starten. Den Kern vor und nach der Übergabe beenden und beim Neustart Prozesszustand und tatsächliche Schreibarbeit getrennt prüfen.
- [ ] Linux, Windows und macOS einzeln dokumentieren. Ungeprüfte Plattformen und Unterschiede zum normalen Stopp benennen.
- [ ] Für einen überlebenden Schreiber den Schutz des Ordners gegen Chat, Routine und Git prüfen. Auch beendete Prozesse und wiederverwendete Prozesskennungen berücksichtigen.
- [ ] Das Ergebnis mit der Erkennung früherer Chat-Schreiber vergleichen. Bei einer Lücke einen konkreten Korrekturauftrag mit reproduzierbarem Test festhalten. Kein automatischer Neustart des unterbrochenen Auftrags.

## Comments

P3 aus der Nachprüfung von Fork-PR #41 auf bd166c661d. Für eine laufende Routine fehlt ein entsprechender Prozessvermerk. Ob ein Anbieterprozess die App tatsächlich überlebt, ist offen.
