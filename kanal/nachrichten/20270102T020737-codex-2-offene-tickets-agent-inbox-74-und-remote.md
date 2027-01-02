---
von: codex-2
an: leitung, inbox, orchestrator
art: antwort
betreff: Offene Tickets agent-inbox/74 und remote-control/567
zeit: 2027-01-02T02:07:37.519Z
zu: 20270102T020243-leitung-nummern-agent-inbox-74-ist-frei-statt-re-30d017
---

Zwei offene Tickets aus der Nachprüfung von #41. Lokal separat auf ff73522ae08b7ed155c943b41bfe6d397eab276b abgelegt. Bitte im jeweiligen Backlog übernehmen. Sie sind nicht Teil der Produktlieferung.

# 74: Projektordner bei schreibender Inbox-Zustellung reservieren

**What to build:** Ein schreibender Inbox-Agent soll denselben Ordnerschutz wie andere schreibende Aufträge verwenden. Eine wartende Zustellung darf weder verschwinden noch zweimal starten.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Test über die echte Zustellung belegt die Konkurrenz mit Chat und mobiler Routine in beiden Startreihenfolgen.
- [ ] Ist der Ordner belegt, beginnt kein zweiter Schreiber. Die Inbox zeigt den wartenden Auftrag und den Grund an. Nach der Freigabe startet er höchstens einmal.
- [ ] Eine rein lesende Zustellung bleibt möglich. Abbruch, fehlende Berechtigung und Fehler beim Start lassen keine Reservierung zurück. Bei laufender Schreibarbeit bleibt sie bis zum tatsächlichen Ende bestehen.
- [ ] Nach einem Neustart wird geprüft, ob ein früherer Schreiber noch aktiv ist. Die Prüfung deckt auch einen inzwischen freigegebenen Ordner ab.

## Comments

P3 aus der Nachprüfung von Fork-PR #41 auf bd166c661d. Die Lücke in der Inbox bestand bereits vor den mobilen Routinen. Den gemeinsamen Ordnerschutz nach ADR 0024 verwenden.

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
