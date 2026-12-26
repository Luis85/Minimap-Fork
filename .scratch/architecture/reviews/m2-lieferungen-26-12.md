# Lieferungen vom 26. Dezember 2026, zweiter Meilenstein

Geprüft als Probe-Merge der ersten drei Lieferungen auf `stand-m2` `2b62f33dcfc52b3861fe2061abdb5686e8194072`: konfliktfrei, alle Typprüfungen, Regeltests, `quality:static` und `quality:change` grün. Alle Unit-Tests: 43547 grün, 61 rot, dieselben Dateien wie vorher auf dieser Maschine (Git 2.43, root, kein `ssh-keygen`). E2E: 25 von 25 grün (Inkrement planen, Jobs 13 und 14, Fragen und Entscheidungen, Interaktionsgast).

| Lieferung | Commit | Urteil |
| --- | --- | --- |
| M2-60, E2E-Aufbauten mit HEAD und Worktree-Liste | `d2d657204ac48e571b8a29fc79a3c61e2345db1c` | mergebar |
| M2-48, Antworten zu `prototype` und `constructor` (agent-driven-interactions/83) | `eef9401081cfc82f0db4cd98efe08ef90172411e` | mergebar |
| Entscheidungen E297 und E298 | `0a9a00bf0a29a73c50fe420e81d7eb2365f91498` | mergebar |
| Erwartung im Azure-Test zu nicht lesbaren Akten (M2-64) | `4d73e003db8ed9585757c51087c4e0d2e4a71476` | mergebar, hier nur gelesen |
| Tickets workflow-board/92, agenten-zugriff/69 und native-pull-requests/33 (REL-146) | `dc03dd51419bad3651a42f7dafe534e51f4f4c90` | mergebar |

- **M2-60:** Nur Testaufbau. Die nachgebauten Ordner tragen jetzt, was echtes Git auch hat; keine Prüfung ist abgeschwächt.
- **M2-48:** Alle sieben Kriterien am Code und an den Tests nachgelesen. Gespeicherte Fragen bleiben lesbar, neue mit so einer Kennung werden mit Pfad abgewiesen, nicht erlaubte Feldnamen nennt der Rahmen.
- **E297, E298:** Beide Antworten des Nutzers im Verlauf der Art-Director-Sitzung im Original gelesen (25.12., 23:33 und 23:56 UTC).
- **workflow-board/92:** Drei Zeilen der Tabelle an `setField` nachgestellt, alle stimmen. **Schwere P1:** Minimap beschädigt eine Datei des Nutzers und meldet Erfolg; der alte Text bleibt aber in der Datei. Schon in `main`, hält den Schnitt nicht (E279).
- **agenten-zugriff/69:** gelesen, P2 wie REL-139.

## M2-64 (P1, owner improvement): Azure-Test rot seit der Akten-Anzeige

`tests/unit/main/azure-devops/pull-request-pairing.test.ts:107` erwartete eine nicht lesbare Akte noch als fehlend. Seit `1ab00050a` steht sie in der Liste und lässt sich nicht ändern, wie E290 es verlangt. **Von mir übersehen:** Ich hatte `1ab00050a` als mergebar gemeldet. Der Test fällt hier schon wegen Git 2.43 um, und ich habe das nur als „bekannt rot“ gezählt. Behebung: `4d73e003d`. Der Test verlangt weiter, dass kein Aufruf und kein Merge geschieht.

**Folge für die nächsten Urteile:** Die 61 hier roten Tests belegen nichts. Für sie zählt nur die CI oder ein Lauf mit neuerem Git.

## Merges in `stand-m2`

Sieben Merges bis `2b62f33dc` nachgerechnet, alle gleich dem automatischen Ergebnis. Danach zwei direkte Commits: `33c30a311` (Satz zur unbelegten Hypothese) und `692dfe717` (57 Haken aus M1, Tickets in der Prüfspalte, keines geschlossen; vier Belege stichprobenweise gefunden).

## REL-142: Texte zur Freigabe von „Steuern“

`44ded6a4b6942212c6d45431c1a5c0ad226fc038` (`pr-369/befunde-rel-142`): **mergebar.** Meldungen, Hilfe, ADR 0059 und `docs/breaking-changes.md` sagen jetzt in beiden Sprachen, dass Tickets erst nach der Freigabe im Fenster geschrieben werden, wo sie steht und dass der erste Schreibversuch nach einem Neustart auch „Sehen“ aufhält. Am Code (`access-register.ts`) nachgelesen, stimmt. Die vier geänderten Erwartungen folgen nur dem längeren Text; Grund und Exitcode bleiben. Offen: Die Beschreibung des Pull Requests muss dasselbe sagen, sie ist nicht Teil der Lieferung.

## Stand `2a7c21ed50bacf5932d9ba29c970bce867d49d15`

- Alle sechs neuen Merges nachgerechnet, gleich dem automatischen Ergebnis.
- Mit REL-142 darauf ist der Stand inhaltsgleich mit meinem Probe-Merge. Dort grün: alle Typprüfungen, Regeltests, `quality:static`, `quality:change`, `check:push`, E2E Kern und Sessions ohne Fenster (30 von 30); Unit-Tests 11506 grün, 1 rot, hier bekannt.
- **Hält weiter:** REL-147 fehlt, und der CI-Lauf 51874710672 läuft noch.

## Stand `364719f1b216f3962bef0ca3a10520ebe21eabf6`

- **CI:** Lauf 51874710672 auf `2a7c21ed50bacf5932d9ba29c970bce867d49d15` grün, samt E2E; nur Linux und nur Betroffenes. Für diesen Stand gilt er nicht (E277).
- **Seitdem:** REL-142 richtig zusammengeführt, dazu der Baubericht. Inhaltsgleich mit dem oben geprüften Probe-Merge, bis auf den Baubericht.
- **Hält** nur noch wegen REL-147; danach braucht der endgültige Stand einen eigenen Lauf.

### Baubericht M2, gelesen

- Die Tabelle stimmt mit meinen Urteilen überein, alle genannten Commits liegen im Stand.
- **Geänderte Erwartungen:** Alle Testdateien verglichen, in denen seit `4576046ce` eine Erwartung wegfiel. Keine ist schwächer. `access-register.test.ts` ist nur aufgeteilt, alle Fälle sind noch da.

**M2-66 (P2, owner umbau): Der Baubericht ist an zwei Stellen unvollständig.**

- Unter „Geänderte Erwartungen“ fehlen: `agent-answered.test.ts` (eine erst halb zugestellte Antwort heißt `unavailable` statt `answer-unconfirmed` und wird danach fertig), `runtime-pause.test.ts` (`halted` mit Grund statt `waiting`), `SettingsExtensionsGroup.test.ts` (Knopf bleibt bis zum Neuladen „Vertrauen zurücknehmen“), `http-host-tokens.test.ts` (`hold`), `contributed-operations.test.ts` und `mcp-server.test.ts` nur mit Verweis auf M1.
- Es fehlt eine Liste der Fehler, die schon in `main` stecken und offen bleiben (E279): workflow-board/92 (P1), native-pull-requests/33 (P1), workflows/92 (P1), agenten-zugriff/69 (P2).

## Stand `3b8912f1c860cee02c851c0d6e7e9c3a851127f9`

- Merge von `befunde-board67-5` nachgerechnet, richtig. Commits ohne Paket hat Sitzung 4 gelesen, kein Einwand. M2-66 ist nachgetragen.
- Lokal: alle Typprüfungen, Regeltests, `quality:static` grün; `check:push -- --voll` grün bis auf oxlint, das am Speicher abbrach. Unit-Tests mit Coverage gefahren, rot nur die auf dieser Maschine bekannten Dateien.

### M2-77 (P1, owner improvement): `quality:health` ist rot, sobald der Pull Request bereit ist

*Regel: `quality:health` hat den Deckel 0 und blockiert „CI grün“. Ein Entwurf misst es nicht, darum blieb es unbemerkt.*

Gemessen mit der Coverage dieses Stands: 15 Funktionen über der Schwelle. Drei davon hängen nicht an dieser Maschine. Für Dateien unter `tests/` gibt es keine Coverage, fallow schätzt sie immer, also auch in der CI:

| Funktion | CRAP | seit |
| --- | --- | --- |
| `streamed`, `tests/fakes/agent-door.ts:81` | 43,1 | agenten-zugriff/38 |
| `sandboxState`, `tests/fakes/platform.ts:82` | 31,6 | zuletzt M2-58 (`b1a57187a`), die Funktion selbst gibt es in `main` |
| `placeFor`, `tests/lint/handler-importe.ts:320` | 31,6 | agenten-zugriff/50 |

Die übrigen zwölf sind hier ohne Aussage: Ihre Tests scheitern an Git 2.43 oder liegen im Projekt `lint`, das ich ohne Coverage fuhr. Das belegt erst ein Lauf mit neuerem Git oder die volle CI.

**Von mir zu spät gemerkt:** Bei 38, 50 und M2-58 habe ich nur die geschätzten Werte aus `quality:change` gesehen, das sie nicht als Fehler zählt.

**Vorschlag:** Die drei Funktionen teilen, ohne eine Prüfung zu ändern. Danach `quality:health` mit Coverage auf dem Schnitt.

## REL-147: Der Grund steht neben „Speichern“

`382596f083459cfe843022427c14f94ee3f42334` (`pr-369/befunde-rel-147`): **mergebar.**

- **In der echten App nachgestellt** (eigene Probe, E2E-Build, Linux): lange, beschädigte Akte öffnen, bearbeiten, speichern. Auf `stand-m2` `3b8912f1c` stand der Grund 480 px über dem sichtbaren Bereich, der Fokus auf `body`. Mit der Behebung steht er im Formular, ist sichtbar, der Fokus bleibt auf „Speichern“. Die Datei bleibt in beiden Fällen bytegleich.
- **Läufe** im Probe-Merge mit `3b8912f1c`: alle Typprüfungen, Regeltests, `quality:static`, `quality:change` grün; Unit-Tests 14820 grün, 3 rot, alle hier bekannt. Keine bestehende Erwartung geändert, 24 neue Testfälle.
- **M2-78 (P2, owner improvement):** In der Liste der Pull Requests, beim Rang und in der Liste eines Arbeitsstands (`PrListItem.vue:79`, `use-pr-ranking.ts:28`, `WorkContextPullRequests.vue:89`) steht der Grund weiter nur im Kopf der Seite oder gar nicht. Gelesen, nicht nachgestellt.

## M2-77: Drei Funktionen im Testcode geteilt

`00800cc2279c12233dbb5c7df8a5431c07f9d065`: **mergebar.** Nur geteilt, keine Prüfung geändert. Im Probe-Merge auf `stand-m2` `346a973d75ad8285d4bd4266ec414d91fb63e197` (Merge von REL-147 richtig) sind Typen, Regeltests, `quality:static` und `quality:change` grün. `quality:health` mit frischer Coverage: die drei liegen unter der Schwelle, ebenso die neue Funktion aus REL-147 und die zwei Skripte. Zehn weitere hängen an Tests mit echtem Git und sind hier nicht messbar; Improvement misst sie mit Git 2.56.

## `befunde-uhr-rest` auf `035f437101036285c2e7f3652769c2841b7ccc37` (UHR-1, M2-61)

**Urteil: mergebar.** Nur Tests und Testhilfen, Basis `stand-m3` `d3043e4d8e29790f00e1554521398748eb7c6a90`, keine Prüfung schwächer.

- **M2-61:** Der Fall wartete nach dem Neustart auf das Raster, vorn steht aber wieder der Tab „Einstellungen“. Er nimmt jetzt `restartAndOpenProject`. 15 von 15 Wiederholungen grün, davor fielen hier und beim Bau einzelne um.
- **UHR-1:** `renderHtml` gibt die gemeinsame Uhr frei; `setup-dom.ts` fragt vor und nach jeder Datei und nennt die, die sie hält.
- **Läufe:** Typen, Regeltests, `quality:static`, `quality:change` und die Projekte `dom`, `ssr` und `renderer-node` ganz grün.

## Stand bei der Pause am 26. Dezember 2026

Gelesen, ohne Befund, aber **ohne Urteil**: Die Testläufe standen an und sind wegen der Pause nicht gefahren.

- **workflow-board/74 und 76**, `stand-m3` `91b2c11fb0dc7e60aa877e7ca256dd5a80d9ba5a`: Der Merge ist nachgerechnet gleich. Bilder und Import laufen als Dienste der Umgebung ohne Fenster; die geänderte Erwartung in `images.platform.test.ts` (`refused` statt `missing` hinter einem Verweis hinaus) ist strenger und steht im Ticket.
- **REL-148, 149, 152**, `f853f10c1cd2171a65581b82089038d49319803e`: „Alle beenden“ (`861c928368`) mitgelesen.
- **REL-155**, `213188efa8e21608eb3cf5988e508913aa0834df`: Die falsche Form von `minimap.select` kommt im Repository nicht mehr vor.

Zu fahren je Paket: Typen, Regeltests, `quality:static`, `quality:change`, Unit-Tests der betroffenen Ordner und E2E.
