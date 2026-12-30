# 433: Eine angefangene Antwort geht auf dem anderen Gerät weiter

**What to build:** Was der Nutzer am Rechner ausgewählt oder geschrieben hat, steht am Handy genauso da und umgekehrt.

**Type:** task

**Status:** needs-triage

**Blocked by:** 431

Gehört zu 430, kommt in 0.1.1.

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
- 29.12.2026, Projektleitung: **Kommt in 0.1.1, nicht in #372.** Entscheidung des Nutzers in der Session der Integration, im Wortlaut: „warten“. Vorher nicht beginnen.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
