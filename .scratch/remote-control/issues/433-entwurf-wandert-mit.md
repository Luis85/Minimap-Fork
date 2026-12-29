# 433: Eine angefangene Antwort geht auf dem anderen Gerät weiter

**What to build:** Was der Nutzer am Rechner ausgewählt oder geschrieben hat, steht am Handy genauso da und umgekehrt.

**Type:** task

**Status:** ready-for-agent

**Blocked by:** 431

Gehört zu 430, vor dem Merge von #372.

Der Teil zum Lesen, Wählen und Senden wird aus `interaction-frame/frame.ts` gelöst, sodass Fenster und Gerät ihn teilen. Die heutigen Fälle am Rechner bekommen vorher Tests.

## Abnahmekriterien

- [ ] Auswahl und Text einer noch nicht gesendeten Antwort stehen auf dem anderen Gerät, ohne dass der Nutzer etwas sichert.
  - Prüfung: critical · Test mit Fenster und Gerät · Nutzer
- [ ] Schreiben beide zugleich, geht kein Text still verloren.
  - Prüfung: critical · Test
- [ ] Kommt eine neue Fassung der Frage, verhält sich das Handy wie der Rechner.
  - Prüfung: critical · Vertragstest für beide
- [ ] Nach einem Neustart von App oder Server ist der Entwurf noch da.
  - Prüfung: critical · Test mit Neustart

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben.
- 29.12.2026, Projektleitung: Aus dem Kanal übernommen: ein Entwurf je Frage, mit Nummer. Wer einen älteren Stand speichert, überschreibt den neueren nicht. Die Cloud prüft auf Verlust von Entwürfen und fremde Geräte.
