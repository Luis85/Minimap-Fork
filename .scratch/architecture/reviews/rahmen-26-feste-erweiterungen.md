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
