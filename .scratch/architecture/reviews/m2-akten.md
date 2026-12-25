# Akten der Pull Requests: KIT-27, AKTE-1, AKTE-2, AKTE-3

Geprüft: `git diff 21c7251f8 efaacb6db` auf `efaacb6db89f8bbdcc97775353164357b3e1d174` (`pr-369/befunde-akten`, enthält `stand-m2` 21c7251f8, sonst keinen offenen Branch), 25. Dezember 2026. Zwei Prüfer; M2-31, M2-33 und M2-34 von der leitenden Sitzung nachgestellt.

**Urteil: Die drei P0 und AKTE-3 sind behoben. Noch nicht mergebar wegen M2-30** (Regeltest rot). M2-31 hält Ticket native-pull-requests/29, darf aber getrennt folgen, damit die P0 nicht warten.

- **Belege:** Die neuen Tests sind auf dem alten Stand rot. 40.000 Zufallsakten je Stufenwechsel in App und Skript, 30.000 über `--sync`, `--migrate`, `--triage` und `--set --block`, dazu 60.000 Köpfe eines zweiten Prüfers: Außer `claim`, `github` und `checks` mit falschem Typ ging kein Feld verloren. Abgelehntes bleibt bytegleich und ruft die Plattform nicht auf. 300 Wettläufe in der App: immer genau einer gewinnt. Alle 66 echten Akten bleiben speicherbar.
- **Kriterien:** Ticket 27 und 28 ganz belegt, Ticket 29 bis auf das zur Anzeige (M2-31).
- **Erwartungen:** keine geändert, eine Importzeile ersetzt.
- **Läufe:** Typen, `quality:static`, `health` und `change` grün; Regeltests 1295 grün, 1 rot (M2-30); Unit-Tests 2682 grün, 1 rot, auf `stand-m2` hier ebenso (`service.test.ts`). E2E, laufende App, Windows und macOS nicht geprüft.

## Zu beheben, owner improvement

- **M2-30 (P1):** *Es kommt keine `.ssr.test.ts` hinzu.* `PrDamage.ssr.test.ts` macht `tests/lint/ssr-tests-fallen-nur.test.ts` rot (31 statt 30). Mit `mountWithApp` prüfen, die Zahl nicht anheben.
- **M2-31 (P1):** *Eine beschädigte Akte wird weiter angezeigt (E290, Kriterium 4 von Ticket 29).* Sind ID oder Titel nicht lesbar, etwa bei Konfliktmarken um `title`, gibt `parseRecord` nichts zurück, und die Akte fehlt in der Liste; es bleibt nur der Zähler „Nicht lesbare Datensätze“. Schon vor der Behebung so, ohne Datenverlust. Vorschlag: Datei und Grund nennen, den Titel aus dem Dateinamen; Test mit dem Fehler vor `id` und um `title`.

## Schon vor dem Umbau, hält nach E279 nichts, braucht ein Ticket

- **M2-33 (P1):** *Kein Schreiber überschreibt still eine fremde Änderung.* Das Skript schreibt ohne den Stand zu prüfen und nicht atomar. Zwei `--set --block` zugleich: In 26 von 30 Läufen meldeten beide Erfolg, und ein Blocker fehlte. Bei voller Platte bleibt eine gekürzte Datei stehen. Vorschlag: Temp-Datei und `rename`, davor mit dem gelesenen Inhalt vergleichen, gegen zwei Skripte eine Sperrdatei.
- **M2-34 (P1):** *Ein Schritt ändert nur, was er setzt.* Ein Stufenwechsel in der App legt den zuletzt gemerkten Abgleich über die Akte (`combine` in `src/main/pull-requests/state.ts`). Hat ein Skript die Akte inzwischen abgeglichen, stehen `head_sha`, `draft`, `labels` und Zuweisungen wieder auf dem alten Stand. Der nächste Abgleich heilt es.
- **M2-35 (P1):** App und Skript löschen YAML-Kommentare im Kopf ohne Meldung. In den echten Akten steht heute keiner.

## P2, owner improvement

- **M2-32:** Neu durch das Paket: `ENVIRONMENT.md` und zum Teil `DESIGN.md` lassen sich mit Schlüsseln wie `1.10:`, `null:` oder `007:` nicht mehr speichern, obwohl das Dokument sie erhält. Die Ablehnung nennt einen Grund, nichts geht verloren.
- **M2-36:** `claim`, `github` oder `checks` mit falschem Typ werden zerlegt oder verschwinden, Exit 0. Der als „ohne Datenverlust“ gemeldete Punkt zu `claim` ist also nicht ohne Verlust. Ablehnen.
- **M2-37:** Text im Rumpf: `--set` löscht den Spiegel „Kommentare auf GitHub“ samt eigenem Text darunter; eine eigene erste Überschrift wird ersetzt; ein PR-Text mit `## Kommentare` verdoppelt sich bei jedem Speichern.
- **M2-38:** `0042` wird `42`, `1.10` wird `1.1`, `1234e5` wird `123400000`, in App und Skript.
- **M2-39:** App, Skript und Kit stufen einige Akten verschieden ein (`__proto__` als Schlüssel, BOM, sehr großer Kopf). `idea.mjs` hängt Text an, ohne den Schutz zu fragen.
- **M2-40:** `--migrate` endet mit 0, auch wenn beschädigte Akten übrig bleiben. Vorschlag: fremde Fassung 0, beschädigt 1. Der Hinweis fehlt in der Warteschlange und am Telefon. Dazu die vier von Improvement genannten Reste.

## Kein Befund

`--sync` mit einem offenen PR auf dem Branch einer lokal gemergten Akte lässt sie als gemergt gelten. Ein Prüfer nannte das einen P1; Ticket 27 verlangt es genau so (Schritt 3 und Kriterium 3). Ob ein neuer PR auf einem alten Branchnamen eine eigene Akte bekommen soll, gehört zur Frage darunter.

## Fragen an den Art-Director

Beide trägt der Plan nicht; Ticket 28 führt die erste selbst als offen.

1. Gleicher Branch wie eine gesperrte Akte: keine zweite, auch nicht mit `--new`. Empfehlung: so annehmen.
2. Ist der Kopf einer Akte unlesbar, legt `--sync` gar keine neuen Akten an, bis sie repariert ist; `--new` schon. Empfehlung: annehmen, aber nur, wenn sich der Branch aus der kaputten Akte wirklich nicht lesen lässt; ist er lesbar, nur für diesen Branch sperren, dann auch für `--new`.

## Nachprüfung `b334b0a577ffeb91090a74e82c096d72de635276`

**Mergebar.** Ein Commit auf `efaacb6db`, nur Tests: `PrDamage.ssr.test.ts` ist weg, derselbe Fall steht mit `mountWithApp` in `PrDamage.test.ts`. M2-30 weg, 1296 Regeltests und 137 Tests der Oberfläche grün. M2-31 bleibt offen und kommt getrennt.

## `befunde-akten-gleichzeitig` auf `73df0fcf0075c6d02becfa9114bcfe870856526f`

**Urteil: mergebar.** M2-33 und M2-40 sind weg, dazu Reste zu den Tickets 27 und 28. Diff allein gelesen, eigene Probe.

- **Sperre:** Jeder Aufruf legt eine eigene Datei an und liest danach den Ordner; von zweien sieht darum mindestens einer den anderen. Geschrieben wird in eine Hilfsdatei, nach einem Vergleich der gelesenen Bytes umbenannt. Der Rest zwischen Vergleich und Umbenennen gegenüber Programmen ohne Sperre steht im Kommentar, wie das Ticket es verlangt.
- **Probe:** je 25 Gruppen aus vier gleichzeitigen `--set --block`. Hier 0 verlorene Änderungen, auch mit 22 harten Abbrüchen, keine halbe Akte, kein Rest im Ordner. Auf `e8b05e8e5` gingen 59 von 100 verloren, alle mit Exit 0.
- **Erwartungen:** `--migrate` endet mit 1, wenn eine beschädigte Akte bleibt; nur dafür ändern sich zwei Zeilen.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen, `quality:static` und `quality:change` grün; 2217 Tests grün, 1 rot (`service.test.ts`, vorher bekannt); `idea.test.mjs` grün. CRAP der Skripte mit Coverage gemessen, unter der Schwelle. Nicht geprüft: Windows, macOS.
- **Bekannte P2** nennt die Lieferung selbst und behebt sie im nächsten Bündel.

## `befunde-akten-anzeige` auf `1ab00050a47ef8911bde5f391e998bacb3d13f1d`

**Urteil: mergebar.** M2-31 und M2-34 sind weg.

- **M2-31 (Ticket 29, E290):** Eine nicht lesbare Akte steht mit Datei und Grund in Liste, Warteschlange und Handy, mit eigener Ansicht. Branch, Plattform und Blocker bleiben offen, damit sie mit keinem fremden Pull Request zusammenfällt. Jeder Schritt daran antwortet `damaged`.
- **M2-34 (Ticket 31):** Ein Schritt schreibt nur, was er setzt; der gemerkte Stand der Plattform gilt nur für die Anzeige. Die alte Probe: Nach einem Stufenwechsel bleiben `head_sha`, `draft`, Labels und Zuweisungen aus der Datei stehen, vorher kamen alte Werte zurück.
- **Kein Feld geht verloren:** 20.000 Zufallsakten. Außer dem schon bekannten Schlüssel `-0` nichts. Zweimal Speichern ändert nichts mehr; vorher tat es das in jedem vierten Fall.
- **Läufe** im Probe-Merge mit `c5b3a993f`: 1303 Regeltests, alle Typprüfungen, `quality:static`, `quality:change` grün; 13961 Tests grün, 1 rot (`service.test.ts`, bekannt); 6 E2E-Fälle mit Pull Requests grün. Keine Erwartung entfernt. Nicht geprüft: Ansicht in der laufenden App, Windows, macOS.
