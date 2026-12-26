# App-Rahmen, Ticket 26: feste Kern-Erweiterungen und Gruppe „Immer an“

Vorab geprüft auf `e239607bc78d814b598086dae6c278d34cfb0547` gegen `f7c877740`, 25. Dezember 2026: zwei Prüfer, ein Gegenprüfer. **Hält.** Kein P0, kein neuer P1.

**Was hält:** die vier offenen Antworten des Nutzers (`kennung-terminal`, `listen-wachsen-mit`, `vergebene-namen`, `englische-namen`), die zwei roten Regeltests (`ereignisse-der-erweiterungen`, `core-glieder`), Kriterium 6 (drei geänderte Tests ohne Bestätigung, gegen Entscheidung 116) und die fehlenden Belege zu den Kriterien 2, 4 und 5.

| Kriterium | Urteil |
| --- | --- |
| 1 Kennungen, Namen, keine Beiträge | erfüllt, vier Rücknahmen machen Tests rot |
| 2 Gruppe mit Zahl 16 | Verhalten getestet; das verlangte Bild aus `npm run live` fehlt |
| 3 Fehlschlag klappt auf | erfüllt, drei Rücknahmen machen Tests rot |
| 4 Tastatur | nicht belegt, siehe RAHMEN26-2 |
| 5 Probe „Entfernen“ | `--list` nennt alle 15, nur `git` fehlt mit Grund; die Probe der übrigen zehn und der Eintrag im Ticket fehlen |
| 6 keine geänderte Erwartung | verfehlt: `worktrees.test.ts`, `core-entries.node.test.ts`, `registry.test.ts`. Alle drei bleiben volle Aufzählungen mit `toEqual`, nichts ist gelockert |

## Befunde (alle P2, owner rahmen)

- **RAHMEN26-1:** *Regel (Q22): Wer eine Erweiterung nutzt, die nicht läuft, steht als „braucht X“.* Nachgestellt: Zwei Nutzer-Erweiterungen, `board` und `dep` mit `uses: ['board']`. Seit dem Paket fällt `board` mit `reserved-id` aus, `dep` steht trotzdem auf „an“ und startet ohne den Dienst, weil die leere Kern-Hülle `uses` erfüllt (`user-entries.ts:98–109`, `extension-host-parts.ts:187`, `host-order.ts:18, 29`). Den Mechanismus gab es schon, das Paket dehnt ihn auf 15 naheliegende Wörter aus. Vorschlag: Eine Kennung, die mit `reserved-id` ausfiel, erfüllt `uses` nicht.
- **RAHMEN26-2:** *Regel: Ein Kriterium gilt erst mit dem Beleg aus seiner Prüfzeile.* Der Test „Tab, Enter“ klickt nur. Mit gesperrtem Enter und Tab am `summary` bleiben alle 42 Tests grün. Dazu fehlen das Bild aus `npm run live` (Kriterium 2) und die Ausgabe von `--list` im Ticket (Kriterium 5).
- **RAHMEN26-3:** *Regel: Ein Eintrag in `docs/breaking-changes.md` nennt den ganzen Weg.* Zeile 277 nennt nur Ordner, `id` und die Einstellungen. Es fehlen `extension-data/<id>/data.json`, `.minimap/extension-settings/<id>.json`, neues Vertrauen und `uses` in abhängigen Erweiterungen. Gelöscht wird nichts.

## Kein Befund dieses Pakets

- „Neue Erweiterung…“ und `validate_extension` nehmen vergebene Kennungen an, erst der Lader lehnt ab. Das galt schon für jede Kern-Kennung; höchstens ein eigenes Ticket.
- Die geänderten Dateien des Clickdummys ändern die abgenommene Form nicht (gelesen, nicht im Browser angesehen).
- Frage ohne Befund: Der zugeklappten Gruppe fehlt durch `display: flex` am `summary` vermutlich das Dreieck; der abgenommene Clickdummy hat denselben Stil. Im Bild aus `npm run live` ansehen.

**Ausgeführt:** alle Regeltests (1391 grün, die zwei bekannten rot), rund 590 und 758 Testdateien der beiden Prüfer; rot nur drei, die ohne das Paket genauso scheitern oder denen hier `ssh-keygen` fehlt. **Nicht ausgeführt:** Build und Budget, E2E, Probe „Entfernen“ je Kennung, Live-App, Screenreader.

## Nachprüfung: `daad0694260f65ba3e7fa31fe984e39554f6aefa` mergebar

Am 26. Dezember 2026: zwei neue Prüfer und ein Gegenprüfer auf `eb4069828`; den Unterschied zu `daad06942` (Entscheidung 137, Vorlesetext) habe ich selbst geprüft. Der Branch enthält Ticket 21 (`d13fb11b0`) und den Schnitt `4881e884f`; die Merges sind richtig aufgelöst. **Kein P0, kein P1. Mergebar**, nach `pr-357/stand` erst, wenn Release den Übertrag bestätigt hat. „Frei“ folgt für den Merge auf `pr-357/stand` mit grünem CI-Lauf.

**Antworten des Nutzers im Original gelesen:** Entscheidungen 132 bis 136 im Leitstand (25. Dezember, 19:51 bis 19:52 UTC), 137 als „ok“ im Chat des Art-Directors (23:33:42 UTC). Die geänderten Erwartungen sind genau die dort erlaubten, alle weiter volle Aufzählungen.

**Erledigt:** RAHMEN26-1 (bis auf den Rest in RAHMEN26-4), RAHMEN26-2, RAHMEN26-3, RAHMEN26-W1. Die Rücknahmen machen Tests rot.

| Kriterium | Urteil |
| --- | --- |
| 1, 3, 6 | erfüllt |
| 2, 7 | erfüllt; Bild aus `npm run live` selbst aufgenommen: „▸ Immer an 16“ zu, „▾“ offen mit „fest“ je Zeile, ohne „Fenster“ und „Einrichtung“ |
| 4 | erfüllt; Journey mit Tab und Enter selbst gefahren, 4 von 4 |
| 5 | `--list` nennt alle 15; Probe für alle 15 grün, `terminal`, `explorer` und `accounts` selbst gefahren. Den Job „Probe Entfernen“ gibt es erst am bereiten Pull Request |

### Befunde (P2, owner rahmen)

- **RAHMEN26-4:** *Regel (Q22, A6): Wer eine Erweiterung nutzt, die nicht läuft, steht als „braucht X“.* Ist die gleichnamige Nutzer-Erweiterung defekt (`invalid-manifest`: kaputtes JSON, fehlende Datei, falsche `id`), steht die abhängige auf „an“ und startet ohne den Dienst; vorher startete sie nicht. Nachgestellt. `lackedBy` (`src/shared/extension-api/discover.ts`) zählt nur `reserved-id`. Vorschlag: für die 15 jede ausgefallene Nutzer-Erweiterung dieses Namens zählen, je ein Testfall. Dazu ist „wie bisher“ in `docs/breaking-changes.md` für die 15 falsch: Ohne eine Erweiterung dieses Namens startete die abhängige bisher nicht.
- **RAHMEN26-5:** *Regel: Der Weg im Rezept muss ohne geänderte Erwartung gehen (A21, Entscheidung 116).* `tests/unit/shared/plugins/fixed-areas.test.ts:41` vergleicht das Ende der Liste mit `HULLS`. Zieht ein anderer Bereich als `sessions` zuerst um, wird er rot (mit `costs` nachgestellt). Vorschlag: gegen `Object.keys(NAMES)` vergleichen; so bleibt er grün. Jetzt ist der Test noch frei änderbar.
- **RAHMEN26-6:** *Regel (Entscheidung 136): Der Clickdummy wird nachgezogen.* `#eingeklappt` zeigt weiter kein Dreieck (`Erweiterungen.vue`, `.always-on summary`), nur `#heute`. Ein Satz in der README genügt.

**Lokal:** auf `eb4069828` alle 1481 Regeltests, Typen (node, web), Format, oxlint, `quality:static`, `quality:change`, Importe 357 von 357, 30.781 betroffene Tests; rot nur acht, die auf dieser Maschine auch sonst scheitern. Auf `daad06942` die Regeltests, Typen (web, E2E), 37 Tests der Gruppe, E2E. **Nicht geprüft:** macOS, Windows, CI, ein echtes Vorleseprogramm, Budget des Einstiegs.

## Behebung `8a19a945db5b43015101b62b1bc48ae828593284` (`pr-357/befunde-rahmen26-4-6`): mergebar

Am 26. Dezember 2026 selbst geprüft auf einem Probe-Merge mit `pr-357/stand` `97cc94796` (konfliktfrei). Kein neuer Befund.

- **RAHMEN26-4: erledigt.** `lackedBy` zählt für die 15 Kennungen jeden Ausfall. Die Rücknahme macht drei neue Fälle rot (Rechnung, Host, Fenster). `breaking-changes.md` sagt jetzt, dass ohne eine Erweiterung dieses Namens die abhängige startet.
- **RAHMEN26-5: erledigt.** Mit `costs` aus `HULLS` bleibt der Test grün.
- **RAHMEN26-6: erledigt.** Die README nennt `#gruppe` und `#eingeklappt` als Entwurf ohne Dreieck.
- **Lokal grün:** 1467 betroffene Tests, 1485 Regeltests, Typen (node, web), ESLint, Format, `quality:static`, `quality:change`. Aus dem Bestand vor Ticket 26 ist keine Erwartung geändert.

## Stand `97cc94796747f17c80ca80544c04f40eb4fd6bbf` (21, 26, REL-126 bis 133 in `pr-357/stand`)

**Frei.** CI-Lauf 51869344142 „Entwurf grün“ auf diesem Commit, samt Build, betroffenen Unit-Tests und E2E; volle Coverage, ESLint und die Probe „Entfernen“ laufen erst am bereiten Pull Request. Drei Merges ohne Auflösung von Hand. Auf genau diesem Commit auch lokal grün: 1485 Regeltests, Typen (node, web, scripts, E2E), Format, oxlint, `quality:static`, `quality:change` gegen `bee4e796d`, Importe 357 von 357.

**Danach `630d0b1ff57fdfdd3ce80af355b3bfbe7f05fad6` (RAHMEN26-4 bis 6):** **frei**, CI-Lauf 51871323692 „Entwurf grün“ samt E2E. Der Baum ist gleich meinem geprüften Probe-Merge. Danach `525714110` nur mit Haken und Belegen in Ticket 21 und 26: Sie decken sich mit den Urteilen; Kriterium 5 von 26 steht zu Recht offen, bis der Job „Probe Entfernen“ läuft.
