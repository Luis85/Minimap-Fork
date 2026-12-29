# 375: Jeder Chat wird einzeln gespeichert

**What to build:** Chats liegen einzeln vor. Ein großer Chat macht keinen anderen langsam, und beim Öffnen lädt Minimap zuerst nur das Ende.

**Type:** task

**Status:** ready-for-agent

**Blocked by:** 371

Verwandt: agent-providers/08 (Speicher mit SQLite) und 09 (Übernahme), daten-und-persistenz/07 (Wachstum)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Befund

Alle Chats stehen in einer Datei und ganz im Speicher. Der Umfang wächst mit jeder Antwort, ohne Grenze. Für die Ablösung gibt es schon Vorarbeit: Ein Speicher mit SQLite und die rücksetzbare Übernahme sind laut agent-providers/08 und 09 gebaut und an künstlichen Profilen geprüft, normale Profile bleiben bei JSON.

## Vorher zu klären

- Passt die Vorarbeit noch zum heutigen Stand der Chats, und wer führt den Bereich: Remote Control oder die Zielarchitektur der Cloud?
- Ausgaben von Werkzeugen und Ziele von Dateiänderungen belegen zusammen rund 12 MB. Was davon braucht der Verlauf, was genügt gekürzt oder auf Abruf?
- Grenze für alte Chats: nichts ohne Zustimmung des Nutzers löschen.

## Abnahmekriterien

- [ ] Eine Änderung in einem Chat liest und schreibt keinen anderen.
  - Prüfung: critical · Vertragstest · standard
- [ ] Ein Chat mit 15 MB öffnet am Handy mit seinem Ende in höchstens einer Sekunde; Älteres lädt beim Hochscrollen nach.
  - Prüfung: critical · Messung mit nachgebautem Bestand · Nutzer
- [ ] Die Übernahme sichert zuerst den alten Bestand, prüft danach Zahl der Chats, Runden und Ereignisse und schaltet erst dann um. Ein Abbruch an jeder Stufe lässt den alten Bestand gültig.
  - Prüfung: critical · Tests mit Abbruch an jeder Stufe, Probelauf mit einer Kopie des echten Bestands · standard
- [ ] Es gibt einen geprüften Rückweg auf die vorige App, der auch seitdem geschriebene Nachrichten mitnimmt.
  - Prüfung: critical · Test · standard
- [ ] Ein beschädigter Chat ist als solcher benannt und hält keinen anderen auf.
  - Prüfung: critical · Test
- [ ] Gelöscht wird nichts ohne Zustimmung des Nutzers, auch die Sicherung nicht.
  - Prüfung: critical · review

## Comments

- 29.12.2026, Projektleitung: Vorschlag: nach 0.1.0. Ein Wechsel des Speichers fasst alle Gespräche des Nutzers an; das gehört nicht kurz vor ein Release. 371 nimmt bis dahin den spürbaren Teil weg.
- 29.12.2026, Projektleitung: **Kommt in #372, Entscheidung des Nutzers:** „wir machen die besseren ladeansichten und die getrennten chats vor dem merge. UX/UI ist wichtig und blockiert, genau wie performance“ Mein Vorschlag „nach 0.1.0“ gilt nicht mehr.
- 29.12.2026, Projektleitung: **Zuerst ein kurzer Vergleich,** hier festzuhalten: die Vorarbeit mit SQLite (agent-providers/08, 09) oder eine Datei je Chat hinter demselben Speicherport. Maßstab: Sicherheit der Übernahme, Rückweg, Aufwand; nur ein Weg bleibt übrig. Die Antwort der Cloud zum Zielweg steht noch aus. Am Bestand des Nutzers wird erst umgeschaltet, wenn er in der Session, die einspielt, Ja gesagt hat.
- 29.12.2026, Projektleitung: **Antwort der Cloud** (Kanal, `20261229T003201-architekt-…` und `20261229T003038-leitung-…`), geschrieben vor der Entscheidung des Nutzers: SQLite bleibt der Zielweg, aber nicht wie in 08 und 09 gebaut, denn die führen ein zweites Register. Empfohlen ist der Umbau nach 0.1.0, geführt vom Session-Kern. Der Zeitpunkt ist durch den Nutzer entschieden: vor dem Merge.
- 29.12.2026, Projektleitung: **Mein Vorschlag für #372:** Der Port `NativeHistory` bekommt „diesen Chat speichern“ statt „alle ersetzen“ (Schritt 2 des Architekten), dahinter eine Datei je Chat im heutigen Format. Gründe: Das Format der Chats bleibt gleich, der Rückweg ist einfach (wieder zu einer Datei zusammenfügen), und SQLite kann später hinter denselben Port. Einwand des Architekten: viele Dateien, kein seitenweises Lesen, und später zieht der Bestand noch einmal um. Die Umsetzung prüft das und hält das Ergebnis hier fest, bevor sie baut.
- 29.12.2026, Projektleitung: **Bedingungen des Architekten, übernommen:** Ein Lauf startet erst, wenn die Nachricht bestätigt gespeichert ist. Nie überholt ein älterer Stand einen neueren. Beenden, Abmelden, Update und Absturz verlieren höchstens, was heute auch verloren ginge (250 ms). Das Register bleibt, wo es ist.
- 29.12.2026, Projektleitung: **Architekt und Leitung tragen den Weg mit** (eine Datei je Chat hinter dem Port, kein SQLite in #372). Verbindlich ist seine Nachricht `20261229T003643-architekt-375-…` im Kanal, vor dem Bau ganz lesen. Das Wichtigste: `save` nennt immer den Chat, `saveLinks()` ohne Angabe entfällt. Zurückgenommen wird nach Kennung, nicht das letzte Element. Nach dem Speichern Schreibrecht, Verbindung und Beenden noch einmal prüfen, bevor ein Lauf startet. Beenden wartet auf offenes Schreiben. Eine kaputte Datei betrifft nur ihren Chat und wird nie überschrieben. Umgezogen ist erst, was zurückgelesen und verglichen ist. Gelöschte Chats und vergessene Ordner verschwinden auch aus der alten Datei.
- 29.12.2026, Projektleitung: 371 und 375 als getrennte Commits. Die Cloud prüft 375 unabhängig vor dem Merge; dafür Commit und Basis nennen. An `ports/native-history.ts`, `sessions/native-*.ts` und `native-history*.ts` arbeitet dort niemand.
- 29.12.2026, Umsetzung: **Vergleich vor dem Bau.** Gemessen am Bestand des Nutzers, nur Zahlen: 26 Chats, 51,5 MB in einer Datei, der größte 15,3 MB, die nächsten 8,8 und 5,2 MB. Jede vollständige Sicherung liest die Datei vorher auch noch einmal ganz.

  | | Eine Datei je Chat | SQLite aus 08 und 09 |
  | --- | --- | --- |
  | Übernahme | Format der Chats bleibt; zurücklesen und vergleichen | zweites Format, zweites Register |
  | Rückweg | Dateien wieder zusammenfügen | eigener Export |
  | Seitenweise lesen | nein, ein Chat ganz | ja |
  | Aufwand vor dem Merge | überschaubar | Umbau des Registers |

  **Ergebnis: eine Datei je Chat,** wie von Architekt und Projektleitung vorgeschlagen. SQLite kann später hinter denselben Port.
- 29.12.2026, Umsetzung: **Zuschnitt, mit einer Abweichung zum Rat des Architekten:**
  - **Speichern bleibt synchron.** `save(eintrag)` und `remove(kennungen)` antworten, wenn die Datei liegt, ohne dazwischen zu warten. Damit gibt es die Stellen 2 bis 4 seiner Liste (Zurücknehmen, Prüfen vor dem Start, Beenden wartet) gar nicht erst. Zurückgenommen wird trotzdem nach Kennung. Der Preis: Schreiben hält den Hauptthread an. Darum schreibt eine laufende Antwort nur das neue Ende ihres Chats, wie heute, und der ganze Chat ist nur ab und zu dran. Die Dauer am 15-MB-Chat messe ich; liegt sie über 0,1 s, kommt sie hier zur Entscheidung.
  - **Je Chat** `native-chats/<Hash der Kennung>.json` und das Ende daneben. Letzte Wahl des Besitzers und Gerät stehen darin; deren eigene Dateien braucht nur noch der Rückweg.
  - **Kein Verzeichnis mit Zustand:** Welche Chats es gibt, sagt der Ordner. Daneben liegt nur die Marke des Umzugs.
  - **Die alte Datei ist die Sicherung.** Minimap schreibt sie nicht mehr, außer um gelöschte Chats und vergessene Ordner auch dort zu entfernen.
- 29.12.2026, Projektleitung: Vergleich angenommen: eine Datei je Chat. **Synchron speichern ist vorerst in Ordnung,** weil es drei Fehlerquellen spart; Maßstab bleibt A4 aus dem Plan, kein Stillstand über 0,1 s. Bitte mit dem Warten auf die Platte messen (`flush`) und auch, während die Platte beschäftigt ist, etwa bei der stündlichen Systemsicherung: Dort entscheidet nicht die Rechenzeit. Liegt ein Wert darüber, kommt das Schreiben des ganzen Chats aus dem Hauptthread, das kleine Ende darf synchron bleiben. Der Architekt bekommt die Abweichung vor dem Bau zu sehen.
