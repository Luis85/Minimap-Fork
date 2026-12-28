# 343: Jeder Turn wird mit seinen Messwerten erfasst, ohne Prompt

**What to build:** Zu jedem Turn einer Session entsteht am Rechner genau ein dauerhafter Datensatz: wann, wo, womit, wie lange, wie viele Token, welche Kosten. Prompt, Antwort und andere Inhalte stehen nie darin.

**Type:** task

**Blocked by:** agent-harness/15

**Status:** needs-triage

Meldung: FB-129 · Verwandt: agent-harness/15 (Auswertung je Lauf im Journal), agent-providers/31 (Verbrauch der Anbieter), kosten/02 und kosten/05 (Lesen, Kostenbuch), 229 und 257 (Kosten und Token richtig zählen), 344, 345

Plan: [Kosten und Analytics](../../kosten/spec.md)

## Anlass

Der Nutzer am 28.12.2026: „Ich will jeden Turn loggen können und seine metriken erfassen. Der prompt wird nicht geloggt. Timestamp, Session, Kosten, Token, Provider, Model, Effort, etc. Wir wollen eine detallierte Auswertung und Analyse bis auf Turn Ebene ermöglichen und Finance und Projekt Breakdowns anbieten können“

**Nutzen:** Eine verlässliche Grundlage, auf der jede Auswertung aufsetzt. Man sieht nicht nur, dass eine Session teuer war, sondern welcher Turn.

## Befund

**Belegt** (nur gelesen):

- Das Kostenbuch speichert Summen je Session, Modell, Effort und Kalendertag. Der einzelne Turn geht darin auf.
- Es liest nur die Transkripte von Claude Code. Sessions anderer Anbieter fehlen; das nimmt agent-providers/31 auf.
- Die Harness-Details kennen den einzelnen Turn schon mit Zeit, Modell, Token, Kosten und Fehlern (`src/shared/harness/turns.ts`). Sie berechnen ihn beim Ansehen aus dem Protokoll der Session, zusammen mit Prompt und Antwort. Der Effort fehlt dort.
- agent-harness/15 schreibt je Lauf Ergebnis, Dauer, Verbrauch und Kosten ins Journal der Session. Es ist freigegeben, aber nicht gebaut.

**Vermutet:** Für Claude lassen sich frühere Turns aus den noch vorhandenen Transkripten nachtragen, weil jede Antwort Zeit, Modell, Effort und Token trägt.

## Vorschlag

| Gruppe | Felder |
| --- | --- |
| Bezug | Kennung des Turns, Session, Projekt, Worktree, Ticket, Feature, Epic, Pull Request; woher gestartet (Mensch, Agent, Autopilot, Ereignis) |
| Zeit | Beginn, Ende, Dauer, Zeit bis zur ersten Ausgabe, Modellzeit, Werkzeugzeit, Wartezeit auf Freigaben |
| Womit | Anbieter, Modell, Effort, Rechteprofil |
| Token | Eingabe, Ausgabe, Cache schreiben, Cache lesen, je Modell |
| Kosten | gemeldet und geschätzt getrennt, Währung, Stand der Preise, Abo oder API |
| Verlauf | Ergebnis, Zahl der Werkzeugaufrufe, Fehler, Subagenten, Verdichtungen |

## Abnahmekriterien

- [ ] Jeder beendete, abgebrochene oder gescheiterte Turn hat genau einen Datensatz, auch nach Absturz oder Neustart der App. Der Ausgang steht darin.
  - Prüfung: critical · Test am Hauptprozess je Ausgang und mit Neustart
- [ ] Der Datensatz enthält keine Prompts, Antworten, Werkzeugausgaben, Befehle, Dateinamen und keine Titel von Sessions. Titel entstehen oft aus dem Prompt; die Anzeige holt sie über die Kennung.
  - Prüfung: critical · Vertragstest: Das Schema hat nur benannte Felder, ein Testtext aus dem Prompt taucht nirgends auf
- [ ] Meldet ein Anbieter einen Wert nicht, steht „nicht bekannt“, nie 0.
  - Prüfung: critical · Test je Anbieter
- [ ] Gemeldete und geschätzte Kosten sind getrennte Felder. Eine Schätzung nennt den Stand der Preise.
  - Prüfung: critical · Unit-Test
- [ ] Subagenten zählen zum Turn, der sie gestartet hat, und sind einzeln ausgewiesen. Wechselt das Modell im Turn, stehen Token und Kosten je Modell da.
  - Prüfung: critical · Unit-Test
- [ ] Die Summe der Turns einer Session stimmt mit ihrer Summe im Kostenbuch überein. Abweichungen, etwa durch Verdichtungen, stehen als eigene Zeile da und verschwinden nicht.
  - Prüfung: critical · Test mit echten Mustern von Transkripten
- [ ] Es gibt eine Quelle: Kostenbuch und Harness-Details rechnen nicht daneben mit eigenen Zahlen.
  - Prüfung: critical · review
- [ ] Abzweigungen und fortgesetzte Sessions zählen keinen Turn doppelt.
  - Prüfung: critical · Unit-Test
- [ ] Die Datensätze bleiben, wenn die Session archiviert oder ihr Transkript gelöscht wird. Der Nutzer kann die Erfassung ausschalten und Datensätze je Projekt oder Zeitraum löschen.
  - Prüfung: standard · Test am Hauptprozess, Komponententest
- [ ] Alles bleibt auf dem Rechner. Nichts geht ohne ausdrücklichen Export hinaus.
  - Prüfung: critical · review
- [ ] Das Schreiben belastet den Hauptprozess nicht spürbar, auch bei 100.000 Datensätzen (313).
  - Prüfung: critical · Messung

## Comments

- 28.12.2026, Feedback: Annahmen: Ein Turn ist ein Auftrag an den Agenten bis zu seinem Ende, gleich ob ihn ein Mensch, ein Agent oder ein Ereignis auslöst. Die Erfassung ist an, weil sie lokal bleibt und keine Inhalte enthält.
- 28.12.2026, Feedback: Gehört fachlich zu `kosten`. Hier angelegt, weil ich nur in diesem Bereich schreiben darf; bitte bei Bedarf umziehen.
- 28.12.2026, Projektleitung: Angenommen, wartet auf den Umbau der Architektur und den neuen Session-Kern. Zieht bei der neuen Planung nach `kosten` um; bis dahin bleibt es hier, damit keine Nummern springen.
- 28.12.2026, Projektleitung: Vorschlag des Solution Architekten, vor dem Bau zu prüfen: Der Lauf ist der eine Datensatz (E368), geschrieben nur vom Harness; Kosten und Finanzen lesen ihn. Geschätzte Kosten werden nicht gespeichert, sondern beim Lesen aus Token und Preisen gerechnet. Auslöser und Agent stehen getrennt (E387). Unbekannte Felder müssen ältere Fassungen erhalten. Keine Obergrenze der Anzahl; wie lange aufbewahrt wird, entscheidet der Nutzer. Terminals sind eine eigene Quelle, weil der Harness ihren Lauf nicht sieht. **Widerspruch zum Kriterium „Ein abgeschlossener Monat ändert sich nicht“ in 345:** Dafür muss der Stand der Preise je Lauf feststehen.
