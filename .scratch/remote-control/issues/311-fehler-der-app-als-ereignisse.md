# 311: Fehler und Diagnose der App als Ereignisse für Agenten

**What to build:** Geht in Minimap etwas schief, meldet die App ein Ereignis, das ein Agent abonnieren kann. Die Einzelheiten liest er danach mit einem eigenen Werkzeug.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-114 · Verwandt: 138 und 239 (Abos), 272 (Eventlog), 297 (lange Vorgänge), 298 (Agenten melden Ereignisse), systemmonitor/06, 10 und 13

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „die app muss auch fehler und debug events für die agents zur subscription bereitstellen“

**Nutzen:** Ein Agent, der an Minimap baut oder es betreut, bemerkt einen Fehler, wenn er geschieht, und untersucht ihn mit Belegen. Heute muss ihn erst ein Mensch sehen und beschreiben.

## Befund

**Belegt** (nur gelesen, dazu der Katalog der laufenden App):

- Fehler schreibt der Hauptprozess als JSON-Zeilen in `main.log` (`src/main/diagnostics/logger.ts`), auch ungefangene. Die Datei ist auf 1 MB begrenzt, dazu eine vorige.
- Die Oberfläche am Rechner meldet ihre Fehler dorthin (`report-error`), ebenso Absturz, Hänger und Ladefehler eines Fensters (`page-health.ts`).
- Für die Handyseite fand sich kein solcher Weg: Ein Fehler dort hinterlässt am Rechner keine Spur.
- Im Katalog der Ereignisse steht kein Fehler der App. Am nächsten kommen `extension.disabled` mit Grund `crashed` und `system-monitor.pressure-changed`. Eine Operation zum Lesen des Protokolls fand sich ebenfalls nicht.
- ADR 0027: Ereignisse tragen nur Kennungen und feste Wörter, und häufige Dinge gehören in einen Strom statt in den Katalog. Fehlertexte können Pfade oder Inhalte enthalten; Namen von Vorgängen im Protokoll sind heute freier deutscher Text.

## Vorschlag

- **Ereignis `app.error-occurred`:** Bereich aus fester Liste (Kern, Fenster, Handyseite, Sessions, Git, Erweiterung, Anbieter), Schwere (Fehler, Absturz, Hänger), eine Kennung für „derselbe Fehler“ und die Fassung der App.
- **Debug:** kein Ereignis je Zeile. Der Agent schaltet mit Zustimmung des Nutzers für begrenzte Zeit ausführliche Diagnose ein und liest sie; ein Ereignis meldet nur, dass die Aufzeichnung fertig ist.
- **Lesen:** eine Operation im Katalog für Meldung, Stelle im Code, Häufigkeit und die Zeilen davor.

## Abnahmekriterien

- [ ] Ein Fehler, den die App heute protokolliert, löst das Ereignis aus: aus dem Hauptprozess, aus einem Fenster, bei Absturz und Hänger. Die Handyseite meldet ihre Fehler ebenso an den Rechner.
  - Prüfung: critical · Test je Quelle
- [ ] Derselbe Fehler weckt höchstens einmal je Stunde und Abo; die Zahl der Wiederholungen steht beim Lesen da. Eine Fehlerflut weckt nicht für jeden einzelnen und bremst die App nicht.
  - Prüfung: critical · Unit-Test mit gestellter Uhr
- [ ] Ein Abo filtert nach Bereich, Schwere und Kennung. Ohne Bereich wird es abgelehnt.
  - Prüfung: critical · Unit-Test
- [ ] Das Ereignis enthält weder Fehlertext noch Pfad noch Inhalt. Beim Lesen sind Zugangsdaten und Pfade außerhalb des Projekts geschwärzt; Texte aus Chats, Terminals und Dateien stehen nie darin.
  - Prüfung: critical · Test mit Fehlern, die Token, Pfade und Chattext enthalten
- [ ] Lesen und ausführliche Diagnose erlaubt der Nutzer je Chat, einsehbar und widerrufbar. Einem anderen Projekt lässt sich nichts zuordnen: Gehört ein Fehler zu ihm, erfährt der Agent nur, dass es ihn gab, oder nichts.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Die ausführliche Diagnose endet von selbst, spätestens nach 30 Minuten und beim Neustart, und ihr Umfang ist begrenzt.
  - Prüfung: critical · Unit-Test
- [ ] Löst das Abo, das Wecken oder der geweckte Agent selbst einen Fehler aus, entsteht keine Schleife.
  - Prüfung: critical · Unit-Test
- [ ] Beendet ein Absturz die App, kommt das Ereignis nach dem nächsten Start nach, einmal.
  - Prüfung: critical · Test mit abgebrochenem Prozess
- [ ] Bricht das Melden, bleibt das Protokoll in der Datei wie heute.
  - Prüfung: standard · vorhandene Tests
- [ ] Fehler stehen auch im Eventlog (272), mit einem verständlichen Satz.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Fehlertexte gelten beim Agenten als Angabe von außen, nicht als Anweisung.
  - Prüfung: critical · Unit-Test
- [ ] Hängt der Hauptprozess, kommt ein Ereignis mit Dauer und Rechenzeit, in der App und unter `minimap serve` ohne Fenster.
  - Prüfung: critical · Test für App und Server
- [ ] Dauerlast des Hauptprozesses und wenig freier Speicher melden sich je einmal am Anfang und einmal am Ende; Startwerte über 80 % für 30 s und unter 600 MB frei.
  - Prüfung: critical · Unit-Test mit gestellter Uhr, auch ohne Fenster
- [ ] Dauert eine Anfrage länger als die Wartezeit des Fragenden, am Handy 8 s, nennt ein Ereignis den Namen des Vorgangs und die Dauer.
  - Prüfung: standard · Unit-Test
- [ ] Riss die Verbindung am Handy ab, meldet es das nach dem Wiederverbinden als eigenes Ereignis, nicht als Fehler; nach einem Neustart des Rechners keines.
  - Prüfung: critical · Test je Fall
- [ ] Steht der Hauptprozess ab etwa 3 s mit viel Rechenzeit still, zeichnet Minimap von selbst kurz auf, welche Funktion rechnet. Zahl und Größe der Aufzeichnungen haben eine Obergrenze. Darin stehen nur Funktionsnamen und Zeiten, keine Inhalte. Gilt in der App und am Server.
  - Prüfung: critical · Test mit gestellter Last und einem Wert, der nicht hineindarf; Halt durch Speichermangel löst nichts aus

## Comments

- 27.12.2026, Feedback: Annahme: Gemeint sind Fehler von Minimap selbst, nicht Fehler in Programmen des Projekts. Jeder Agent kann fragen, nicht nur der, der an Minimap arbeitet.
- 27.12.2026, Feedback: Lässt sich teilen: zuerst Ereignis und Lesen für Fehler, dann die Handyseite, zuletzt die ausführliche Diagnose. Die Kennung „derselbe Fehler“ braucht feste Namen für Vorgänge; zu prüfen, ob systemmonitor/06 dafür schon genügt.
- 27.12.2026, Projektleitung: Freigegeben sind **Teil 1** (Ereignis und Lesen) und **Teil 2** (Handyseite), nach 298 Teil 1. Der Nachtrag zu ADR 0027 deckt 298 und 311 gemeinsam ab. **Teil 3**, die ausführliche Diagnose, wartet: Erst zeigt sich, ob Teil 1 im Alltag genügt; danach frage ich den Nutzer. Vor dem Bau bitte mit systemmonitor/06, 10 und 13 abgleichen und nichts doppelt anlegen.
- 27.12.2026, Projektleitung: Erster Nutzer bin ich selbst: Nach jedem Update sehe ich heute von Hand im Protokoll nach. Bei der Handyseite zählt auch „Verbindung verloren“ nicht als Fehler, sonst meldet jeder Neustart einen.
- 29.12.2026, Umsetzung: **Ergänzung, über die Session „Remote Control Neustart nach Absturz“ gemeldet.** Der Nutzer dort, wörtlich: „gibt es die möglichkeit den server zu überwachen auf errors oder probleme oder bestimmte events? Also einen diagnose port der einfach angeschaltet werden kann und ein agent kann auf die events subscriben?“ und auf den Vorschlag, 311 zu ergänzen und nach der Pull-Request-Ansicht zu bauen: „ja, gib das weiter und 311 vorziehen“. Kein eigener Port; Ereignisse über `events.subscribe` und die vorhandene Tür. Alles gilt auch unter `minimap serve` ohne Fenster. Dazu kommen:
  1. **Hauptprozess hängt.** Gemessen wird es schon (`main-thread.blocked` im Protokoll); Dauer und Rechenzeit unterscheiden Rechnen von Warten.
  2. **Dauerlast und wenig freier Speicher,** je mit einem Ereignis fürs Ende. Startwerte: über 80 % für 30 s, unter 600 MB frei. Zu prüfen: ob `system-monitor.pressure-changed` am Server ohne Fenster läuft.
  3. **Langsame Anfrage,** etwa vom Handy länger als dessen Wartezeit von 8 s, mit dem Namen des Vorgangs.
  4. **Abbruch der Verbindung am Handy:** Das Handy meldet ihn nach dem Wiederverbinden. Das weicht vom Hinweis der Projektleitung vom 27.12. ab, „Verbindung verloren“ nicht als Fehler zu zählen. Vorschlag: eigenes Ereignis statt Fehler, und keines, wenn der Rechner in der Zeit neu gestartet wurde.

  Die Regeln oben bleiben. Nicht hier: Einen Absturz des Servers meldet er nicht selbst; das gehört zu 366. Als Kriterien trage ich die vier Punkte ein, sobald die Projektleitung sie freigibt.
- 29.12.2026, Projektleitung: **Die vier Ergänzungen sind freigegeben,** bitte als Kriterien eintragen. Zu 4 gilt dein Vorschlag: eigenes Ereignis, kein Fehler, und keines nach einem Neustart des Rechners. Die Schwellen für Last und Speicher sind Startwerte; sie sollen im Alltag dieses Nutzers nicht dauernd wecken. Kein eigener Port. **Platz:** Der Nutzer will 311 vorziehen. Ich lege ihm vor: direkt nach dem Merge von #372, vor 0.1.0, zuerst Teil 1 mit den vier Punkten, unabhängig von #383. Bis zu seiner Antwort nicht beginnen.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“):** direkt nach dem Merge von #372, vor 0.1.0, zuerst Teil 1 mit den vier Punkten, als eigener Pull Request und unabhängig von #383. Vorher braucht es den Nachtrag zu ADR 0027.
- 29.12.2026, Projektleitung: Der Architekt hat den Nachtrag zu ADR 0027 und fünf Hinweise zum Bau geliefert: Kanal, `20261229T021234-architekt-311-…`, vor dem Bau ganz lesen. Wichtig: Die Kennung „derselbe Fehler“ ist zufällig, nicht aus dem Text berechnet; Namen von Vorgängen enthalten teils Pfade und dürfen nicht hinaus; Zustände melden nur Beginn und Ende, keine Messwerte; „Dauerlast“ meint Minimap selbst, `system-monitor.pressure-changed` den Speicher des ganzen Rechners. Reihenfolge: erst Fehler, dann Zustände. Den Absatz zu Meldungen von Agenten weglassen, solange 298 fehlt. Den Wortlaut nimmt der Nutzer mit dem Pull Request an.
- 30.12.2026, Projektleitung: Von selbst aufzeichnen bei langen Halten gehört zu Teil 1, vor 0.1.0. Anlass und Messwerte in 350. Gebaut wird erst nach dem Wort des Nutzers.
