# App-Rahmen, Ticket 22: `ViewHost` und der Ansichts-Vertrag

Geprüft: `ad3f04894e09fc86383d92e40bdda7d1a1ff0a57` (`pr-357/oberflaechen-architektur-22`) gegen `pr-357/stand` `5257141101`, 26. Dezember 2026. Zwei Prüfer, ein Gegenprüfer; Code von mir gelesen.

**Urteil der ersten Prüfung: hält wegen RAHMEN22-1 und RAHMEN22-2** (Stand heute: nächster Abschnitt). Kein P0. Beide brauchen eine Entscheidung des Nutzers. Heute ändert sich in der App nichts: Keine Region nutzt `ViewHost`, und `useWindowKey` alt gegen neu rief dieselben Zuhörer in derselben Folge.

## Frei: `2102f7d2c48d5e4a8ca22c93ec0c186881a3943c`

Geprüft am 26. Dezember 2026. Zwei Zeilen in Plan und Ticket über `771478d1e`, kein Code. Entscheidung 138 gibt Frage und Antwort aus dem Leitstand richtig wieder; Kriterium 5 behält seinen Wortlaut und gilt mit dieser Ausnahme. Damit sind RAHMEN22-1 bis 14 erledigt und alle sieben Kriterien erfüllt, 5 mit Ausnahme. Format und 1520 Tests zu Doku, Skills und Skripten grün. E2E liefen auf dem Branch von Ticket 23 (`d338617e6`), der diesen Code enthält: 109 von 110 grün, der rote Fall ist schon auf `5257141101` rot. **Nicht gefahren:** CI, echte App.

## Nachprüfung, 26. Dezember 2026: `53df04bf78b3d1d20504f7d57fa1ea13a2b99a99`

**Urteil: hält nur noch wegen RAHMEN22-2**, der auf den Nutzer wartet (`fokus-beim-laden` im Leitstand). RAHMEN22-1 und 3 bis 12 sind behoben. Zwei Prüfer, ein Gegenprüfer; Code von mir gelesen.

**Lokal grün:** 1485 Regeltests, Typen (node, web, E2E, scripts), `quality:static`, `quality:change` (nur geschätzt: CRAP 31,6 für `settle`), oxlint, ESLint, Format, 12577 Oberflächentests, Build, Budget. **Nicht gefahren:** E2E, CI, echte App; die Messung zu Kriterium 4 ist gelesen, nicht wiederholt.

- **RAHMEN22-1:** Der Fokus bleibt beim Auslöser, selbst nachgestellt mit echtem Dialog; die Rücknahme macht Tests rot. Heute holt ihn nur das Terminal zurück, für den Editor fand sich keine Stelle.
- **Kriterien:** 1 bis 4, 6 und 7 erfüllt (4: höchster Median 50,5 ms). 5 teilweise, bis RAHMEN22-2 entschieden ist.

**Nachtrag, `771478d1e5f8ce66b17172ed7101ce89a7154460`:** RAHMEN22-13 und 14 sind behoben, wie vorgeschlagen; ohne die neue Zeile wird ihr Test rot. Regeltests, Typen der Oberfläche, static, change, oxlint, ESLint, Format und 173 berührte Tests grün; die übrigen Läufe gelten für `53df04bf7`. RAHMEN22-2 bleibt offen.

### P2, owner rahmen, neu

**RAHMEN22-13: Ist der Auslöser nach einem Dialog weg, nimmt `ViewHost` den Fokus vor der Ansicht.**
*Regel:* A6. *Stelle:* `ViewShell.vue`, Watcher auf `overlays.stack`; heute `focusAfterDeparture` in `use-row-departure.ts`. *Beleg:* echte `FeatureRows.vue`, Epic-Dialog durch einen einfachen ersetzt, die Zeile verschwindet: heute steht der Fokus auf der Nachbarzeile, mit `ViewHost` auf der h1 oder der Hülle. Wirkt erst mit Ticket 27. *Vorschlag:* nach dem `await nextTick()` dort `if (focusLost(document.activeElement)) await nextTick()`, erprobt, alle Fälle richtig; dazu ein Test mit `useRowDeparture`. Sonst als Hinweis in Ticket 27.

**RAHMEN22-14: Scheitert das Einsetzen in einer stehenden Ansicht, kann auch ihr Abbau werfen, und das alte Bild bleibt stehen.**
*Regel:* Dokumente passen zum Code. *Stelle:* Kopf von `ViewHost.vue`, letzter Hinweis in Ticket 24. *Beleg:* nachgestellt mit einem werfenden Attribut vor einem Kind; der Ausfall wird der nächsten Ansicht zugeschrieben. Ohne `ViewHost` verhält sich Vue gleich, ein echter Aufrufer ist nicht bekannt. *Vorschlag:* den Rest in Ticket 24 nennen und die Sätze einschränken, kein Umbau in 22.

## Erste Prüfung: `ad3f04894`

| Kriterium | Stand |
| --- | --- |
| 1 Laden beim Zeigen, Schema | erfüllt; Randfälle RAHMEN22-7, 8 |
| 2 Fokus, Esc, Verlauf, Tab, Ansage | an der Probe-Ansicht erfüllt; zwei Fokusregeln offen (RAHMEN22-1, 2) |
| 3 Ansicht in Ansicht, `navigate` | erfüllt |
| 4 höchstens 100 ms | Werte liegen vor, alle Mediane darunter; nachher aber vor der Nacharbeit gemessen (RAHMEN22-4) |
| 5 Ladeanzeige, Fokus nach dem Laden | teilweise (RAHMEN22-2) |
| 6 Budget | erfüllt, selbst gefahren; `ViewHost` ist noch nicht enthalten |
| 7 keine Erwartung geändert | erfüllt gegen `5257141101`; gegen `main` nicht verglichen |

## P1, owner rahmen, Entscheidung beim Nutzer

**RAHMEN22-1: Nach Dialog, Suche oder Auswahl holt die Ansicht den Fokus vom Auslöser.**
*Regel:* A6, kein sichtbarer Unterschied; das Ticket: „bis zu einer anderen Entscheidung gilt das heutige Verhalten“. *Stelle:* `ViewShell.vue`, Watcher auf `overlays.stack`; ein Test schreibt es fest. *Beleg:* Fokus in einem Eingabefeld außerhalb, Dialog auf und zu: heute bleibt er dort, mit `ViewHost` steht er in der Ansicht. Nur Terminals holen ihn heute zurück. Eine Seite kann es nicht verhindern, `focus()` erfährt den Anlass nicht. *Empfehlung:* Vorgabe ist der Auslöser; eine Ansicht wie das Terminal sagt ausdrücklich, dass sie ihn will.

**RAHMEN22-2: Geht der Nutzer beim Laden woandershin, bekommt die Ansicht den Fokus nicht.**
*Regel:* A6 und Kriterium 5 („der Fokus geht nach dem Laden an die Ansicht“). *Stelle:* `takesFocusFrom` in `view-focus.ts`. *Beleg:* Heute springt er nach dem Laden auf die Überschrift, mit `ViewHost` nicht. Das Ticket nennt die Abweichung, fragt aber nicht danach. *Empfehlung:* so lassen, es ist besser. Es fehlt nur die Entscheidung als Ausnahme zu A6 und die Ergänzung von Kriterium 5 mit Zustimmung des Nutzers.

Die Frage zu `quiet` aus dem Ticket ist mit Entscheidung 123 beantwortet („ohne den Fokus zu nehmen“).

## P2, owner rahmen

Zuerst diese:
- **RAHMEN22-3:** *Was ein Ticket weitergibt, steht im Zielticket.* Die Hinweise für 25, 27, 28, 35 und 36 stehen nur in 22, auch das Ende von `.pane-more`. In 27 fehlt dazu: Feature Backlog, Board und Arbeitsstand nehmen heute keinen Fokus (Workflows prüfen).
- **RAHMEN22-4:** *Kriterium 4 misst vorher und nachher.* Nach der Messung änderte `245354b4c` sieben Quelldateien. Vor dem Haken nachmessen, Commit nennen.
- **RAHMEN22-5:** *Ungespeichertes geht nicht verloren.* Wirft ein kleiner Teil beim späteren Neuzeichnen, baut `ViewHost` die ganze Ansicht samt Entwurf ab. Nur melden und stehen lassen, oder als Kriterium in 24 und 35, spätestens vor 35.
- **RAHMEN22-6:** *`hidden` heißt „gerade nicht zu sehen“.* Eine aufgenommene Ansicht bekommt `false`, auch wenn die äußere verdeckt ist. Weitergeben wie Esc.
- **RAHMEN22-7:** *„Der nächste Aufruf lädt neu.“* Ein synchron werfender Lader bleibt für immer gescheitert: `pending.delete` läuft vor `pending.set` (`view-loading.ts`).

Danach:
- **RAHMEN22-8:** *Neue Angaben erreichen die Ansicht.* Macht ihr Schema daraus `Set` oder `Map`, ist der Schlüssel immer gleich, und sie zeigt still den alten Inhalt.
- **RAHMEN22-9:** *Esc gehört der sichtbaren Ansicht.* Eine per `KeepAlive` weggelegte innere Ansicht verbraucht es weiter.
- **RAHMEN22-10:** *Der Fokus bleibt, wo die Ansicht ihn setzt.* Gibt `focus()` nichts zurück, nimmt die Hülle ihn weg, ohne Meldung.
- **RAHMEN22-11:** *Dokumente passen zum Code.* `architecture.md:515` lässt `shell` aus („sonst nichts“); der Kopf von `view-focus.ts` nennt `ViewHost.vue` statt `ViewShell.vue`.
- **RAHMEN22-12:** *Eine Rücknahme macht einen Test rot.* Grün bleibt: Die abgebaute Ansicht bekommt weiter Esc, während die nächste lädt; `useWindowKey` meldet `note` nicht ab (Lücke bestand schon).

## Läufe

Alles grün: 1485 Regeltests, Typen (node, web, E2E), Format, oxlint, ESLint der geänderten Dateien, `quality:static` (Importe 357 von 357), `quality:change`, Build, Budget, alle 12533 Tests der Oberfläche (`dom`, `renderer-node`, `ssr`). `quality:change` schätzt für `settle` in `ViewShell.vue` CRAP 31,6 und meldet es ohne zu blockieren; die CI misst es.

**Nicht geprüft:** E2E, CI, die Messung selbst, die echte App, Typen von `scripts`.

## Entscheidung zu RAHMEN22-2

Der Nutzer hat am 26. Dezember 2026, 08:19 UTC, im Leitstand entschieden (Rahmen-Entscheidung 138): Der Fokus bleibt, wo er ihn hingesetzt hat. Am Code ändert sich nichts. Offen, bis der Plan die Ausnahme zu A6 und Ticket 22 die Ergänzung von Kriterium 5 nennt; danach nur dies nachprüfen.
