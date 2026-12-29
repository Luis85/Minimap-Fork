---
stage: verify
---

# 219: Der untere Rand des Chats bewegt den Verlauf nur einmal

**What to build:** Antippen des Eingabefelds, Senden, Tastatur und Hinweise ändern den Platz des Verlaufs in einer Bewegung statt in mehreren Sprüngen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-021, FB-029 · Verwandt: 56 (Freigaben ohne Springen), 74 (Rahmen), 79, 202 (Tastatur einklappen), 212, 217, 218, 134

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 45

## Anlass

Zweiter Teil der Durchsicht, um die der Nutzer am 26.12.2026 bat (Zitat in 218). Später am selben Tag, mit 217 und 218 in der App: „wenn ich den composer öffne, verschiebt sich/springt noch immer das ganze layout“, und dazu: „wenn ich den composer öffne soll die topbar nicht springen“. Als Vorbild schickte er das Bild einer anderen App: Kopf an seinem Platz, Eingabefeld direkt über der Tastatur.

**Nutzen:** Nach dem Tippen landet der Blick sofort dort, wo die Antwort beginnt.

## Befund

**Belegt** (Code gelesen, nicht am Gerät gemessen):

1. **Senden bewegt den Verlauf mehrfach.** Die Nachricht erscheint, das Eingabefeld wird eine Zeile, die Tastatur geht zu, die Navigation kommt zurück; danach folgt der Wechsel der Statuszeile (217). Jede Änderung der Höhe rollt sofort hart ans Ende (`resized` in `use-chat-scroll.ts`).
2. **Schließen wird nicht vorausgesehen.** Beim Öffnen der Tastatur macht die Seite vorab Platz, beim Schließen wartet sie auf die Meldung von Safari oder 350 ms (`use-visible-area.ts`).
3. **Hinweise schieben den Verlauf hoch.** „Chat beginnt“, Fehlerhinweise, die Leisten für Entwurf, Übergabe und Pull Request und „Nächste Session“ kommen einzeln über dem Eingabefeld dazu und verschwinden wieder (`SessionView.vue`, `SessionDock.vue`).
4. **Das Eingabefeld wächst beim Antippen** um die Zeile mit Auswahl und Knöpfen, im Lauf manchmal zusätzlich um „Entwurf für danach“ (`ComposeDock.vue`).
5. **Scheitert das Senden,** kehrt der Text zurück: Das Feld wächst wieder, die Nachricht verschwindet, und ein Hinweis kommt dazu, alles auf einmal.
6. **Öffnen springt sofort um.** Beim Antippen wird der Rahmen schlagartig auf die erwartete Höhe verkleinert, die Navigation verschwindet, und das Eingabefeld wächst (4). Die Tastatur fährt erst danach ein. Einen Übergang gibt es nicht (`makeRoom` in `use-visible-area.ts`, `PhoneFrame.vue`).
7. **Danach kommt oft eine zweite Stufe.** Beim ersten Öffnen ist die Höhe der Tastatur nur geschätzt, absichtlich eher zu hoch: 46 % der Höhe, bei 844 px also 388 px. Meldet Safari die echte Höhe, rückt alles nach. Der gemessene Wert gilt nur, bis die Seite neu lädt (`frame/keyboard.ts`).
8. **Der Kopf wird beim Öffnen niedriger.** Mit offener Tastatur gilt die Seite als niedrig (`data-low`). Dann schrumpft der Kopf von mindestens 54 auf 48 px und sein Innenabstand auf 1 px; ein zweizeiliger Titel wird einzeilig. Titel und Knöpfe rücken dabei nach oben. Der neue Kopf aus 132 macht dasselbe, von 56 auf 48 px (`ScreenTop.vue`, `low:`).

**Vermutet:** Beim Öffnen fallen 6 und 7 zusammen als Springen auf. Auf dem iPhone fällt beim Schließen 2 am stärksten auf, weil Safari die neue Höhe erst spät meldet. Das zeigt nur ein Film am Gerät.

## Abnahmekriterien

- [ ] Ein Film vom iPhone zeigt Senden mit offener Tastatur vorher und nachher. Die Stufen der Bewegung stehen in den Comments.
  - Prüfung: review · Film am Gerät · Nutzer
- [ ] Beim Antippen des Eingabefelds gehen Feld, Navigation und Verlauf in einer Bewegung an ihren Platz, zusammen mit der Tastatur. Danach rückt nichts nach.
  - Prüfung: critical · Komponententest, dazu Film vom iPhone · Nutzer
- [x] Der Kopf bleibt beim Öffnen und Schließen der Tastatur unverändert: gleiche Höhe, gleiche Zeilen, Titel und Knöpfe an derselben Stelle. Nur im Querformat darf er niedriger sein.
  - Prüfung: critical · Test im Browser, der seine Lage misst, dazu am iPhone · Nutzer
- [ ] Das gilt auch beim ersten Öffnen nach dem Neuladen; eine einmal gemessene Tastaturhöhe bleibt am Gerät gemerkt. Ändert sich die Höhe, etwa durch eine andere Tastatur, stimmt der Platz danach wieder.
  - Prüfung: standard · Unit-Test · manual
- [x] Das Feld bleibt beim Öffnen immer sichtbar, und Safari verschiebt die Seite nicht (74).
  - Prüfung: critical · vorhandene Tests, dazu am iPhone · manual
- [ ] Nach „Senden“ bewegt sich der Verlauf in einem Zug zu seiner endgültigen Lage; danach steht er still, bis neuer Inhalt kommt.
  - Prüfung: standard · Film · manual
- [x] Bewegungen folgen „Bewegung reduzieren“: Dann wechselt die Lage einmal, ohne Übergang.
  - Prüfung: standard · Komponententest
- [ ] Vorübergehende Hinweise verschieben den Verlauf nicht, verdecken aber weder die letzte Zeile dauerhaft noch einen Knopf. Fehler bleiben stehen, bis man sie schließt.
  - Prüfung: standard · Test im Browser bei 390 und 320 px · manual
- [ ] Am unteren Rand taucht nie ein Knopf dort auf, wo eben noch ein anderer war, ohne den vorhandenen Schutz vor Doppeltipps.
  - Prüfung: critical · Komponententest
- [x] Scheitert das Senden, stehen Text, Anhänge und Grund da; die Tastatur öffnet sich nicht von selbst.
  - Prüfung: standard · vorhandene Tests aus 202
- [x] Wer weiter oben liest, behält seine Zeile bei allen diesen Wechseln.
  - Prüfung: standard · Test im Browser

## Comments

- 26.12.2026, Feedback: Vorschlag: nach 217 und 218, zusammen mit 134 oder kurz davor, weil 134 das Eingabefeld neu baut. Umfang nach dem Film noch einmal prüfen.
- 26.12.2026, Feedback: Um das Öffnen ergänzt (FB-029), Befund 6 und 7 und drei Kriterien. Das Ticket war da schon freigegeben, aber noch nicht begonnen.
- 26.12.2026, Feedback: Befund 8 und das Kriterium zum Kopf nach einer Klarstellung des Nutzers ergänzt.
- 26.12.2026, Umsetzung: Gebaut, wartet auf die CI.
  - **Kopf:** Er richtet sich nur noch nach der Höhe der Seite, nicht nach der Tastatur. Niedriger ist er nur quer.
  - **Eine Bewegung:** Eingabefeld, unterer Rand und Verlauf gleiten zusammen in 250 ms, mit dem Verlauf der Tastatur von iOS. Beim Schließen wartet die Seite nicht mehr auf Safari, sondern beginnt sofort.
  - **Höhe der Tastatur:** bleibt je Breite am Gerät gemerkt. Beim allerersten Öffnen wird geschätzt und danach in einer zweiten, kurzen Bewegung nachgezogen.
  - **Doppeltipp:** Solange die Tastatur schließt, höchstens 350 ms, nimmt die Navigation keinen Tipp an.
  - **Hinweise:** „Chat beginnt“ und Fehler stehen oben über dem Verlauf statt im Fuß; ein Fehler bleibt, bis man ihn schließt.
  - **Gemessen** in Chromium und WebKit bei 390 und 320 px, je Bild, mit nachgestellter Tastatur: Der Kopf stand in allen 40 Abläufen still. Vorher sprang er beim Öffnen und Schließen zwischen 78 und 51 px. Das Feld ging vorher in ein bis zwei Sprüngen von bis zu 358 px an seinen Platz, jetzt in Schritten von höchstens 61 px. Wer am Ende liest, bleibt in jedem Bild am Ende; wer weiter oben liest, behält seine Zeile auf den Punkt genau. Mit „Bewegung reduzieren“ wechselt die Lage ohne Übergang.
  - **Nicht geprüft:** iPhone und Film. Der Browser hat keine echte Tastatur; ob Dauer und Beginn zu ihr passen, zeigt nur das Gerät.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Offen bleibt, was der Film oder das iPhone zeigen muss.
- 27.12.2026, Feedback: **Am iPhone nicht behoben.** Der Nutzer, vom Homescreen, iPhone 14 mit iOS 27.2, mit `b3b2c38cbc`: „der kopf verschiebt/springt immernoch“. Dass er die neue Fassung hat, ist sehr wahrscheinlich: Die mit 230 geänderte Lage von „Mehr zum Chat“ sieht er. Die Kriterien zum Kopf und „Safari verschiebt die Seite nicht“ sind damit am Gerät nicht erfüllt.
  - **Belegt** (Code gelesen): Der Kopf wird nicht mehr niedriger. Er hängt aber über `top: var(--visible-top)` an `visualViewport.pageTop` (`PhoneFrame.vue`, `use-visible-area.ts`). Verschiebt iOS die Seite, wandert er zuerst mit und wird erst nach der Meldung zurückgesetzt. Das sähe wie ein Sprung aus.
  - **Belegt:** Seit diesem Ticket gilt die neue Höhe beim Antippen nur bis zum nächsten Bild. Dann beginnt `begin()` in `frame/glide.ts` wieder bei der alten Höhe, und das Eingabefeld steht zu Beginn der 250 ms noch dort, wo die Tastatur hinkommt.
  - **Vermutet, Verdacht 1:** iOS prüft die Lage des Felds nicht nur im Moment des Antippens, sondern auch danach. Dann verschiebt es die Seite gerade wegen der Bewegung. Die Tests im Browser können das nicht zeigen, weil dort keine echte Tastatur die Seite verschiebt. Allein erklärt es den Fehler nicht sicher, denn er bestand schon vorher; damals schrumpfte aber zusätzlich der Kopf.
  - **Vermutet, Verdacht 2:** iOS meldet mit offener Tastatur eine andere `innerHeight` oder einen anderen `safe-area-inset-top`. Beide bestimmen den Abstand über dem Kopf (`leastTop`, `border-top`), und der Kopf rückt.
  - **Unterscheiden ohne Bau:** Mit „Bewegung reduzieren“ in iOS entfällt das Gleiten. Bleibt der Kopf dann ruhig, spricht das für Verdacht 1. Der Nutzer ist gefragt.
  - **Vorschlag:** Vor der nächsten Korrektur am Gerät messen statt schätzen. Für einen Ablauf je Bild festhalten: `pageTop`, `offsetTop` und Höhe von `visualViewport`, `innerHeight`, `scrollY`, `safe-area-inset-top`, Lage von Kopf und Eingabefeld. Nur Zahlen, keine Inhalte, vom Nutzer ausgelöst und am Rechner lesbar. Eine mögliche Korrektur für Verdacht 1: Das fokussierte Feld steht sofort an seinem Ziel, und nur der Verlauf gleitet.
- 27.12.2026, Projektleitung: Wieder in Arbeit, dem Vorschlag folgend: **zuerst messen, dann eine Korrektur, die aus der Messung folgt.** Die Messung schaltet der Nutzer unter Einstellungen ein, sie läuft höchstens 10 Minuten, hält nur Zahlen fest und schickt sie an den Rechner; danach ist sie aus. Ist der Fehler behoben, kommt sie wieder heraus.
- 27.12.2026, Umsetzung: Die Messung ist gebaut (`0b10704878`, `a62e02cdf0`), wartet auf die CI.
  - **Einschalten:** Handy, Einstellungen, unter „App“: „Tastatur messen, 10 Minuten“. Dann im Chat das Eingabefeld ein paarmal öffnen und schließen. Der Schalter nennt, wie viele Abläufe am Rechner ankamen, und geht nach zehn Minuten oder beim Neuladen aus.
  - **Lesen:** im Protokoll der App, Zeilen `remote-control.motion`. Je Bild steht dort eine Reihe mit den Werten aus dem Vorschlag, dazu, wann Safari `resize`, eine Verschiebung oder ein Rollen meldete.
  - **Inhalte:** Der Rechner nimmt nur Zahlen an; Text lehnt er ab (Test).
  - Eine Korrektur gibt es noch nicht; sie folgt aus den Zahlen.
- 27.12.2026, Projektleitung: **Am iPhone des Nutzers gemessen**, App `a62e02cdf0`, vom Homescreen, 390 × 844, ohne „Bewegung reduzieren“. Zwölf Abläufe (sechsmal auf, sechsmal zu), der Kopf sprang. Zeilen `remote-control.motion` in `~/.config/Minimap/logs/main.log`, 00:29:08 bis 00:29:54 UTC.

  | Beim Öffnen, in allen sechs Abläufen | `pageTop` | sichtbare Höhe | `innerHeight` | Rahmen | Feld oben–unten |
  | --- | --- | --- | --- | --- | --- |
  | Antippen, 0 ms | 0 | 797 | 797 | 797 | 620–664 |
  | erstes Bild, 32 bis 35 ms | 0 | 797 | 797 | 401 | **299–343** |
  | Gleiten beginnt, 39 bis 43 ms | 0 | 797 | 797 | 703 bis 705 | 601–645 bis 603–647 |
  | iOS meldet sich, 118 bis 146 ms | **120,7** | 401 | 676 | 401 | 298,7–342,7 |

  - **Belegt:** iOS verschiebt die Seite bei jedem Öffnen um 120,7 px, obwohl das Feld im Moment des Antippens schon frei über der Tastatur steht. Beim Schließen nimmt es das nach 56 bis 76 ms zurück. Der Rahmen gleicht es erst mit der Meldung aus; dazwischen wandert der Kopf vermutlich mit. Dieses Wandern selbst zeigen die Zahlen nicht, sie sehen nur die Seite.
  - **Sehr wahrscheinlich:** iOS rückt das Feld in die **Mitte** des freien Teils. Mitte des Felds im ersten Bild 321, Mitte des freien Teils 401 / 2 = 200,5, Unterschied 120,5; auf ganze Gerätepixel gerundet 120,7.
  - **Verdacht 1 (Gleiten) passt nicht:** Die Verschiebung ist immer gleich und passt zur Lage vor dem Gleiten. Zur Lage während des Gleitens gehörte ein größerer, wechselnder Wert.
  - **Verdacht 2 passt nicht:** `safe-area-inset-top` bleibt 0 und der Abstand über dem Kopf 28. `innerHeight` ändert sich zwar, verschiebt den Kopf aber nicht.
  - **Vorschlag für die Korrektur:** Im Moment des Antippens das Feld so stellen, dass seine Mitte schon in der Mitte des erwarteten freien Teils liegt, etwa mit einem `transform` am Eingabefeld. Dann hat iOS nichts zu verschieben. Vor dem nächsten Bild zurücknehmen und wie bisher gleiten; zu sehen ist die Zwischenlage dann nie. Das gilt für jede Höhe des Felds, auch mit mehreren Zeilen.
  - **Prüfen:** Unit-Test auf die Lage beim Antippen, danach dieselbe Messung am Gerät: `pageTop` muss in jedem Bild 0 bleiben, bei einer und bei mehreren Zeilen. Die Messung bleibt so lange drin.
  - **Nebenbei gesehen, Ursache offen:** Das Feld steht nach dem Schließen 48 px tiefer (668) als vor dem nächsten Öffnen (620). Neben der Tastatur ist es ebenso (347 und 299). Etwas unter dem Feld kommt oder geht also außerhalb der Bewegung. Bitte ansehen, ob das ein zweiter sichtbarer Ruck ist.
- 27.12.2026, Umsetzung: Korrektur gebaut wie vorgeschlagen.
  - **Was geschieht:** Beim Antippen steht das Feld bis zum nächsten Bild in der Mitte des erwarteten freien Teils (`frame/centred-field.ts`). Zu sehen ist das nie. Danach gleitet es wie bisher.
  - **Geprüft:** Unit-Test auf die Lage beim Antippen, mit einer und mit mehreren Zeilen. Ob iOS dann stillhält, zeigt nur das Gerät. Die Messung bleibt drin: `pageTop` muss in jedem Bild 0 sein. Die erste Reihe nach dem Antippen zeigt das Feld nun in der Mitte (etwa 178 bis 222).
  - **Noch offen, erste Tastatur auf einem neuen Gerät:** Ihre Höhe ist dann geschätzt. Die Mitte stimmt erst ab dem zweiten Öffnen genau.
  - **Die 48 px, Ursache gefunden:** Das leere Feld ist ohne Fokus eine Zeile, mit Fokus kommt darunter die Zeile mit den Knöpfen dazu (`.rests:not(:focus-within)` in `PhoneComposer.vue`). Das wechselt im Moment des Antippens, nicht außerhalb davon; die Messung sieht nur schon den neuen Stand. Das Feld macht also am Anfang der Bewegung einen Satz von 48 px, in dieselbe Richtung wie das Gleiten. Der Kopf bewegt sich dabei nicht. Ob das stört, zeigt sich erst, wenn der Kopf ruhig ist. Vorschlag: mit 134 lösen, dort wird das Eingabefeld ohnehin umgebaut.
- 27.12.2026, Projektleitung: **Die Korrektur wirkt.** Der Nutzer am iPhone mit App `f055a72546`: „kopf ist ruhig“. Seine Messung bestätigt es: acht Abläufe (viermal auf, viermal zu, 01:58:25 bis 01:58:40 UTC), `pageTop` in jedem Bild 0, vorher 120,7; der Kopf steht in jedem Bild bei 28. Damit ist auch die Ursache bestätigt: iOS rückte das Feld in die Mitte.
  - **Nicht gemessen:** ein Feld mit mehreren Zeilen; in allen Abläufen war es 44 px hoch. Dafür gibt es nur den Unit-Test.
  - Die Messung kann wieder heraus, mit dem nächsten passenden Push.
- 27.12.2026, Umsetzung: Die Messung ist wieder ausgebaut, `Entwurf grün` auf `da0309a7ab` (https://github.com/MichaelKayos/Minimap/actions/runs/52044272226). Kopf und Safari hat der Nutzer am iPhone bestätigt, mit einem einzeiligen Feld. Der Satz von 48 px beim Antippen geht an 134, darum bleibt „in einer Bewegung“ hier offen, ebenso die übrigen Kriterien ohne Haken.
- 27.12.2026, Umsetzung: Der Satz von 48 px beim Antippen ist behoben: Das Feld wächst in einer Bewegung mit der Tastatur, in Chromium ein stetiger Zug ohne Sprung. Örtlich gebaut, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an. Am iPhone nicht geprüft.
