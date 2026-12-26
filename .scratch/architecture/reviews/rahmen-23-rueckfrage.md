# App-Rahmen, Ticket 23: Lebensdauer und Rückfrage

Geprüft: `d338617e6ae09eaccbc9190e4ff3d58d6f1821ee` (`pr-357/oberflaechen-architektur-23`) gegen `771478d1e` (Ticket 22) und das heutige Verhalten auf `5257141101`, 26. Dezember 2026. Fünf Prüfer (Kriterien, heutige Wege, neuer Ablauf, Tests, echte App), zwei Gegenprüfer; Kernstücke von mir gelesen.

**Urteil: hält wegen RAHMEN23-1, 2 und 7.** Dazu enthält es Ticket 22, das auf RAHMEN22-2 wartet. Alle zehn Kriterien sind erfüllt, 1 und 2 als Regel, die noch keine Region ruft. Wo sich alt und neu in der echten App unterschieden, verlor alt Eingaben.

**Zufallsprobe geklärt:** Die vier Abläufe mit verlorenem Text (alt 599) sind echt, aber alt und nicht aus diesem Ticket: [entwuerfe-aus-main.md](entwuerfe-aus-main.md). Ohne Zurücktippen gab es in 27000 weiteren Abläufen neu keinen stillen Verlust in Dateien (alt 2238 Meldungen), auch nicht mit der Behebung zu RAHMEN23-1.

## P1, owner rahmen

**RAHMEN23-1: Bekommt eine Datei während des Wegs ein neues Feld, bleiben Tab oder Fenster ohne Meldung offen.**
*Regel:* A6. *Stelle:* `about`, `saving` (zweimal) und `unsaved` in `stores/editing.ts` nehmen das Wächter-Objekt als Schlüssel; `takeParked` übergibt denselben Entwurf an einen neuen Wächter. *Beleg,* mit echten Stores alt gegen neu: Tab b schließen, während der Frage das Fenster schließen, zweimal „Speichern“ oder zuletzt „Verwerfen“: alt geht das Fenster, neu nicht. Tab dahinter schließen, „Speichern“, während des Schreibens auf den Tab klicken: alt zu, neu offen. Verloren geht nichts. *Vorschlag:* dort `guard.path` als Schlüssel, der Stand bleibt der Text; ausprobiert, alle Fälle wie vorher, 1550 Tests grün. Nicht Pfad und Text zusammen, das macht zwei Fälle rot. Dazu die Fälle in `leave-meanwhile.node.test.ts`, und im Ticket den Satz „Sichtbar anders, nur nach einer Eingabe …“ berichtigen.

**RAHMEN23-2: Wer nach der Antwort weiterschreibt, dessen Tab bleibt ohne Meldung offen.** Entscheidung beim Nutzer.
*Regel:* A6, kein sichtbarer Unterschied ohne Entscheidung. *Beleg:* „Automatisch speichern“ aus, „Speichern“ oder „Verwerfen“ gewählt und währenddessen weitergetippt: alt schloss der Tab, und das Neue war weg; neu bleibt er offen. Für das Fenster deckt es Kriterium 8, für Tab, Feld, Zurück und Workspace nichts. Das Ticket nennt es unter „Sichtbar anders“, fragt aber nicht. *Empfehlung:* so lassen, es schützt Arbeit; die Ausnahme zu A6 eintragen und mitfragen, ob ein kurzer Hinweis erscheinen soll.

**RAHMEN23-7: Wer beim Schließen hin und zurück tippt, bekommt den Zwischenstand gesichert.**
*Regel:* Das Ticket sagt zu: „Wer weitertippt, während diese oder eine andere Datei sichert, bekommt sie vor dem Gehen noch einmal gesichert.“ *Stelle:* `saveLate` in `frame/leave-answers.ts` hängt die neue Antwort an und lässt die frühere stehen. *Beleg,* selbst nachgestellt: „Automatisch speichern“ an, langsame Platte, „EINS“ tippen, schließen, während des Sicherns „ZWEI“, während des Nachsicherns wieder „EINS“: Der Tab schließt still, auf der Platte steht „ZWEI“. Alt ging in diesem Ablauf auch etwas verloren, es ist keine Verschlechterung; der Weg ist aber neu. *Vorschlag:* nach dem Nachsichern frühere Antworten derselben Quelle entfernen (nach RAHMEN23-1: desselben Pfads); ausprobiert. Dazu ein Test.

## P2, owner rahmen

- **RAHMEN23-3** (mit 23-1): *Vorn darf man weiterschreiben.* Weiterzeichnen auf der Whiteboard-Seite hält das Schließen eines Tabs dahinter auf. In `pageStaysFront` (`leaving-plan.ts`) `!frame` streichen; ausprobiert.
- **RAHMEN23-4** (mit 23-1): *Eine Schutzregel braucht einen Test.* Diese Rücknahmen bleiben bei 2430 Tests grün: in `prepareLeave` der Stand zum gefragten Text beim Wechsel des Workspace (die wichtigste); das zweite Argument von `addLeaveCheck` in `use-workflow-library.ts`; beim Fenster ohne Ansicht mit `leave` der Widerruf vor der Zustimmung und eine werfende Anmeldung; schon vorher `allowed &&` in `confirmPage` und `view.page === page` in `plugins/leaving.ts`.
- **RAHMEN23-5:** *Dokumente passen zum Code.* `neue-kern-erweiterung.md:103` nennt `finishPanes`, das es nicht mehr gibt; `erweiterungs-api.md:118` nennt `identity`, `keep` und `moves` nicht.
- **RAHMEN23-6:** *Was ein Ticket weitergibt, steht im Zielticket.* `lifeOf` gilt nur im Hauptbereich und meldet rechts oder verschachtelt Gezeigtes als `gone` oder `parked`: Satz an der Funktion, Hinweis in 35 und 36. Die Rückfrage geht je Ansicht nach allen Angaben, nicht nach `identity`; sie fragt also zu viel, nie zu wenig: Satz im Vertrag und Hinweis in 34 bis 36. Kein Umbau jetzt.

Schon in `main`, kein Befund gegen 23: Knoten einer Canvas in einem Tab dahinter scheinen durch die Einstellungen (`visibility` in `LayoutArea.vue`); eigenes Ticket.

**Fragen des Tickets:** Vor dem Merge braucht keine eine Antwort. „Trotzdem schließen“, der Grund in schmalen Tabs, verschachtelte Plätze und die rechte Leiste müssen vor der ersten Ansicht mit `leave` stehen.

**Lokal grün:** 1485 Regeltests, Typen (node, web, E2E, scripts), `quality:static` (Importe des Rahmens 355 statt 357), `quality:change` (vier Stellen nur geschätzt bei CRAP 31,6), oxlint, ESLint, Format, 39279 Unit-Tests, Build, Budget. 13 Unit-Tests rot in sechs Dateien, die auf dieser Maschine auch sonst rot sind. E2E der Jobs 03, 04, 06, 12, 14, 16 und 17: 109 von 110 grün; `dev-browser-fassung` ist auf `5257141101` mit derselben Meldung rot. **Nicht geprüft:** CI, macOS und Windows, die gepackte App.

## Entscheidung zu RAHMEN23-2

Der Nutzer hat am 26. Dezember 2026, 08:20 UTC, im Leitstand entschieden (Rahmen-Entscheidung 139): Der Tab bleibt offen, ohne zusätzlichen Hinweis. Am Code ändert sich dafür nichts. Offen, bis der Plan die Ausnahme zu A6 nennt. RAHMEN23-1 und 7 halten weiter.
