# Belege zu Meilenstein M1: App-Rahmen (#357)

## Schnitt des App-Rahmens mit M1 des Umbaus: freigegeben, 25. Dezember 2026

**Commit:** `4881e884f2cba18294066472a1aea9ae758363b2` = `cbddabf527baea2c3b5509ba7d55026b4ea57781` (`pr-357/stand`) mit `4576046ce26124dd54c3928e0c73a1d461f89d09` (freigegebener Schnitt M1 des Umbaus). Kein offener P0 oder P1 aus Rahmen oder Umbau. Enthalten: die elf Tickets aus Stufe 0 (03, 04, 07, 16 bis 20, 73 bis 75), der Entwurf der Stufe 1 (G5), `main` bis `b26e44f0d`. Nicht enthalten: Ticket 21 (frei auf `d13fb11b0`) und 26 (hält).

**Auflösung:** Konflikte nur in ADR 0021, `docs/architecture.md` und `docs/howto/entwicklungsbefehle.md`. Zeilenweise verglichen: Keine Zeile einer Seite ging verloren, der Absatz „Jede Regel hat genau ein Werkzeug“ trägt beide Ergänzungen. Vierzehn Dateien haben beide Seiten geändert, am Code sind es nur Importpfade neben neuer Logik.

| Beleg | Ergebnis auf `4881e884f` |
| --- | --- |
| CI-Lauf 51847586278 | `Entwurf grün`: 39.503 Unit-Tests in zwei Teilen, dazu 157 und 59 (PTY), E2E 264 von 264, auch die auf der Prüfmaschine roten Dateien |
| Regeltests, Typen, Statik | selbst gefahren: 1425 Regeltests, Typen (node, web, E2E), `quality:static` grün, Kit gleich der Vorlage |
| Komplexität und CRAP | 0 Funktionen über einer Schwelle. Coverage zusammengesetzt aus dem vollen Lauf des Umbaus (`c6cb93d23`) und einer neuen Messung aller Oberflächentests samt `ssr` auf diesem Stand, nicht aus einem einzigen Lauf |
| R-A13, R-A1, R-A17 | 129 Tests grün; Importe 357, Importeure 498 Zeilen. Gegenproben: gestrichener Import und gestrichener Importeur machen die Tests rot |
| R-A1, Zählung | 357 statt 356 bei der ersten Freigabe: `plugin-slots.ts` → `autopilot-template.ts` kam mit #333 aus `main`, angenommen bis Ticket 62 (Entscheidungen 80 und 122) |
| R-A21 | Der Rahmen entfernt gegenüber `main` keine `expect(`-Zeile. Es fehlen 18, alle aus dem Umbau; sie stehen in `meilenstein-m1-umbau.md` |
| Proben „Entfernen“ | `inbox` und `interactions` grün, dieselben geduldeten Dateien wie im Umbau |
| `npm run wertstrom:spur` | 21 von 21 Anforderungen mit Ticket; G1 bis G5 erfüllt, G2, G3 und G5 mit Auflage |

**Bedingung erfüllt:** `check:push -- --voll` auf diesem Commit grün, laut Merge und Release. `pr-357/stand` steht seit dem 25. Dezember 2026, 22:01 UTC, nachgesehen auf `4881e884f`. Aus der Freigabeprüfung acht P2, REL-126 bis 133 (`release-rahmen-m1-schnitt.md` auf `pr-369/release`), owner rahmen; REL-133 gehört zu app-rahmen/144.

**Schon in `main`, offen (E279):** dieselben acht Tickets wie beim Schnitt M1 des Umbaus, siehe `meilenstein-m1-umbau.md`.

**Nicht geprüft:** macOS, Windows, das gebaute Paket, die übrigen Proben „Entfernen“, volles ESLint in einem Lauf auf diesem Commit.

**Kleinigkeiten:** `.scratch/page-widgets/specs/page-widgets.md:71` nennt noch den „Entwurf der ADR“ auf `pr-357/entwurf-g5`; hier gilt ADR 0060. `TabBar.attention.test.ts` („ein später geöffneter Tab …“) war einmal unter Coverage-Last rot, danach dreimal allein und in der CI grün.

---

## Urteil: M1 des Rahmens ist frei, 25. Dezember 2026, 14:46 UTC

**Commit:** `68afc9ecd9849fea345002b5f8a559ef90aae82c`. Der Stand `d19043c2d7d8f398da8e0e167a336f6e40512d67` fügt nur zwei Textdateien hinzu (Idee Page Widgets) und ist ebenso frei: `check:fast` gegen `68afc9ecd` grün, 364 Tests, die Dokumente lesen, eingeschlossen.

**Schnitt:** `1e693326ddcdea2cac214b92d387f2ffd2b2636b` (Haken gesetzt, dazu die Idee Page Widgets) ist frei. Gegenüber `68afc9ecd` ändern sich nur Dateien unter `.scratch`; `check:fast` und die 18 Regeltests, die Dokumente lesen (594 Tests), sind darauf grün.

**Berichtigt:** Mein „frei“ für `c51868eb37f631133276ec5955b489971acaa8d5` war falsch. Dort war `tests/lint/adr-nummern.test.ts` rot, weil Page Widgets ADR 0060 nannte. `check:fast` fährt das Projekt `lint` nicht, und ich hatte es nicht dazugenommen. Ab jetzt laufen diese Regeltests bei jedem Merge mit, auch wenn er nur Dokumente bringt.

**Tickets:** 03, 04, 07, 16, 17, 18, 19, 20, 73, 74, 75. **Offene P0 oder P1:** keine.

| Beleg | Ergebnis auf `68afc9ecd` |
| --- | --- |
| R-A13, Liste für Rahmen und gemeinsam; R-A1, Ratsche; R-A17, Importeure | 129 Tests grün. Importe 369 (356 und 13 Fachdateien) in 20 Listen, Importeure 499 in 33 Listen |
| Gegenproben | rot bei gestrichener Zeile, bei neuer Zeile mit alter Zahl, bei gestrichenem Importeur und bei einem neuen Import aus `frame/` in einen Bereich; `quality:static` nennt ihn mit Exit 1 |
| R-A21 | 0 `expect(`-Zeilen fehlen gegenüber `main` (`bd8fa8bdc`). Zwei erwartete Texte in `check-push.test.ts` sind geändert; der Nutzer hat das als einmalige Ausnahme angenommen (Entscheidung 92) |
| voller `npm run check`, zwei Worker, 46 min | Abhängigkeiten, Format, alle Typen, ESLint, oxlint, Build und Budget grün. Tests: 35 837 grün, 13 rot, 79 übersprungen. **Endet darum mit Exit 1.** Es sind die 13 bekannten Fälle dieser Maschine (root, Git-Variablen); dieselben sechs Dateien sind im CI-Lauf auf diesem Commit vollständig grün |
| `npm run quality` mit der Coverage dieses Laufs (einzeln, weil der volle Check nach roten Tests vorher endet) | grün, 0 Funktionen über einer Schwelle. QUALITAET-1 ist weg |
| `quality:change` | grün, kein neuer Befund, auch kein geschätzter |
| CI-Lauf 51795536321 | „Entwurf grün“; das ist nicht „CI grün“ und gibt keinen Merge nach `main` frei |
| `npm run wertstrom:spur` | 21 von 21 Anforderungen mit Ticket; offen sind nur G2, G3 und G5, die erst ab Stufe 1 sperren (Entscheidung 59) |

**Haken:** 07/3, 07/4, 17/3, 17/4, 18/1 und 74/1 bis 74/4 dürfen gesetzt werden.

**Grenzen, die im Bericht stehen müssen:** 17/4 erkennt nicht, wenn jemand Zeile und Zahl zusammen erhöht. Nichts lief auf Windows oder macOS. #351, #333 und #79 aus `main` sind nicht enthalten; sie kommen mit dem nächsten Paket. Offene P2 stehen in `belegung.md`.

---

Älterer Stand:

Stand: `f7e1724df0ce7358b2234a7c0308b0306aaebf17`, 25. Dezember 2026. `main` des Forks (`bd8fa8bdc`) ist ganz enthalten. Das neuere `main` des Hauptprojekts (#333, #378) ist es nicht; es kommt als eigenes Paket, danach ist R-A21 neu zu zählen.

| Anforderung | Soll an M1 | Ist | Gegenprobe |
| --- | --- | --- | --- |
| R-A13 | Test der Liste für Rahmen und gemeinsam (Ticket 16) | `tests/lint/rahmen-liste.test.ts`, 53 Fälle grün | Rot bei: gelistete Datei fehlt; gemeinsame Datei importiert einen Bereich (statisch, nur mit Wirkung, dynamisch); Rahmen importiert etwas, das nicht gelistet ist |
| R-A1, Ratsche | Erlaubnisliste, fallow, Zahl nur kleiner (Tickets 17, 19, 20) | 369 Zeilen, `LINES = 369`: 356 Importe und 13 Fachdateien im Ordner des Rahmens. Das ist die Ausgangszahl für M2 | Rot bei verwaister Zeile und bei gestrichener Zeile mit bestehendem Import; `quality:static` rot bei einem neuen Import aus `frame/` in einen Bereich |
| R-A17 | Listen der Importeure (Ticket 18) | 500 Zeilen, `LINES = 500`, 16 Fälle grün. Ausgangszahl für M2 | Rot bei verwaistem Eintrag. Ein neuer Importeur wird genannt und bleibt grün, wie bis Ticket 25 vorgesehen |
| R-A21 | keine entfernte oder geänderte `expect(`-Zeile gegenüber `main` | 0. Ohne Erkennung von Umbenennungen stehen 149 Zeilen als entfernt, alle 149 stehen wortgleich in der umgezogenen Datei | Zählung, kein Regeltest |

**Wie sich die Zahlen entwickelt haben:** Ticket 17 legte die Liste mit 352 Zeilen an, seit `4205de118` sind es 369. Der Zuwachs kommt aus Entscheidung 79 und aus Importen, die der erste Stand übersehen hatte (B1, B2), nicht aus neuen Abhängigkeiten.

**`npm run wertstrom:spur`:** Exit 0. 21 von 21 Anforderungen haben ein Ticket. Kein Kriterium trägt einen Haken mit Beleg (0 von 260), auch nicht in den Tickets 16 bis 20. G1 und G4 sind erfüllt, G2, G3 und G5 stehen als offen; das ist so entschieden (Entscheidung 59): Sie blockieren erst die Tickets ab Stufe 1.


**Tickets:** 6 von 10 belegt, 07, 17, 18 und 20 nur teilweise ([Urteile](ticket-urteile-rahmen-m1.md)). Die vier Zählungen oben gelten, der Meilenstein ist wegen TICKET-1 bis TICKET-4 und QUALITAET-1 noch nicht erreicht.

**`npm run check` mit zwei Workern (nachgeführt):** gelaufen auf `f7e1724df`, Exit 1.
- Abhängigkeiten, Format, alle Typen, ESLint, oxlint, Build und Budget: grün.
- Unit-Tests: 35 753 grün, 13 rot, 79 übersprungen. Dieselben 13 sind auf `main` rot. Ursache ist diese Maschine: sieben durch root, sechs durch gesetzte Git-Variablen. Ohne beides sind alle 195 Tests der sechs Dateien grün.
- `npm run quality` mit der Coverage dieses Laufs: **rot**, eine Funktion über der Schwelle, siehe QUALITAET-1.

## QUALITAET-1. P1 · `frameBoundary` liegt über der CRAP-Schwelle, `npm run check` und damit „CI grün“ scheitern

**Stelle:** `scripts/quality/quality.mjs:161`

**Befund:** CRAP 30, Komplexität 5, 0 % getestet. Die Funktion ist neu aus Ticket 17. Bisher stand sie nur als geschätzter Wert da, jetzt ist sie mit echter Coverage gemessen. „Entwurf grün“ misst das nicht, der volle Lauf eines bereiten Pull Requests schon.

**Vorschlag:** Den Lauf von fallow und die Auswertung nach `scripts/lib/app-frame.mjs` ziehen und dort testen, oder die Funktion teilen.

## Unterschied durch `main` mit #381: mergebar, 25. Dezember 2026

Geprüft: `bee4e796d27995f3b5687cf65bb4d0de10d498bd` (`pr-357/main-381`), Merge von `4881e884f` mit `main` `b7c74b58d` (#381, feste Orte für erzeugte Dateien). Beurteilt ist nur dieser Unterschied: 31 Dateien, keine unter `src/`. **Mergebar.** Als Schnitt gilt er erst mit grünem CI-Lauf 51856718776 auf genau diesem Commit.

- **Von Hand gelöst, richtig:** `check-push.mjs` führt die sieben Regeltests beider Seiten, sein Test nennt nur den neuen Namen des Schritts, `entwicklungsbefehle.md` beschreibt beides. Zeilenvergleich je Datei: Sonst ging nichts verloren und nichts kam zurück.
- **Erwartungen:** Außer dem Namen des Schritts in `check-push.test.ts` (zwei Zeilen) ändert der Merge keine bestehende.
- **Selbst gefahren auf diesem Commit:** alle 1429 Regeltests (vier neue aus #381), 1494 Tests unter `tests/unit/scripts` und zur Umgebung, Format, oxlint, `quality:change` gegen `4881e884f`; Importe des Rahmens weiter 357 von 357. Kein Skript schreibt noch nach `dist/code-doku` oder `dist/metriken`. `npm run clean` ohne `--apply` läuft.
- **Nicht geprüft:** #381 selbst (Inhalt von `main`), `npm run clean -- --apply`, macOS und Windows. `check:push -- --voll` meldet der Merge-Koordinator als grün.

**Freigegeben als Schnitt:** `bee4e796d27995f3b5687cf65bb4d0de10d498bd`. Lauf 51856718776 endete auf genau diesem Commit mit „Entwurf grün“ (Linux: Typen, betroffene Unit-Tests, Build und PTY, betroffene E2E). Er ersetzt `4881e884f`.
