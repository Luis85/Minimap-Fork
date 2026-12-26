# 35: Bearbeiten eines Pull Requests überschreibt nach „Neu laden“ still, was andere inzwischen geschrieben haben

**What to build:** Ändert jemand die Akte eines Pull Requests, während ihre Beschreibung in Minimap zum Bearbeiten offen ist, geht dieser Text nach „Neu laden“ und „Speichern“ verloren. Minimap meldet Erfolg und zeigt den fremden Text vorher nicht.

**Type:** bug

**Status:** needs-triage

## Was passiert

Ändert jemand die Akte eines Pull Requests, während ihre Beschreibung in Minimap zum Bearbeiten offen ist, geht dieser Text nach „Neu laden“ und „Speichern“ verloren. Minimap meldet Erfolg und zeigt den fremden Text vorher nicht.

Das erste Speichern lehnt Minimap noch richtig ab: „Prüfstand veraltet. Bitte neu laden.“ Wer dem folgt, verliert den fremden Text. Nach dem Neuladen steht im Formular weiter nur der eigene, die Meldung ist weg, und das nächste Speichern gelingt.

Die Ablehnung ist nicht einmal nötig: Wer bei offenem Formular zuerst „Neu laden“ drückt und dann speichert, überschreibt die fremde Änderung ohne jede Warnung.

Betroffen sind alle drei Felder des Formulars, also Titel, Beschreibung und Tickets, auch wenn der Nutzer nur eines davon geändert hat. Die fremde Änderung kann von einem Agenten, einem Skill, einem Editor oder einem Pull kommen.

Ursache: `edit` in `src/renderer/src/components/pull-requests/PrDescription.vue` kopiert die Werte beim Öffnen. Ein neuer Stand ändert die Kopie nicht. `save` schickt sie ganz, zusammen mit der Revision des neuen Stands (`change` in `src/renderer/src/stores/pull-requests.ts`). Der Hauptprozess vergleicht nur diese Revision (`change` in `src/main/pull-requests/index.ts`), hält das Speichern für aktuell und schreibt. Welchen Stand der Nutzer beim Öffnen sah, erfährt er nicht.

## Was passieren sollte

Hat sich seit dem Öffnen etwas an Titel, Beschreibung oder Tickets geändert, überschreibt Minimap es nicht ohne eine Entscheidung des Nutzers. Er sieht die fremde Fassung neben seiner und wählt; bis dahin bleiben beide erhalten.

## Schritte zum Nachstellen

1. Einen lokalen Pull Request öffnen, bei „Beschreibung“ „Bearbeiten“ wählen und den Text ändern, ohne zu speichern.
2. In einem Editor dieselbe Akte im Ordner seines Branches unter `.minimap/pull-requests/` öffnen, der Beschreibung einen Absatz hinzufügen und speichern.
3. In Minimap „Speichern“: „Prüfstand veraltet. Bitte neu laden.“
4. „Neu laden“ wählen. Das Formular zeigt weiter nur den eigenen Text, der fremde Absatz erscheint nirgends.
5. „Speichern“: Das gelingt, und der fremde Absatz fehlt in der Datei.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über die Seite mit echter Datei: bearbeiten, von außen ändern, speichern, neu laden, speichern · manual
- [ ] Hat sich Titel, Beschreibung oder die Liste der Tickets seit dem Öffnen des Formulars geändert, schreibt „Speichern“ nichts, bis der Nutzer gewählt hat. Es ist gleich, wodurch der neue Stand ins Fenster kam.
  - Prüfung: review · Test je Feld und je Weg: abgelehntes Speichern mit „Neu laden“, „Neu laden“ ohne vorheriges Speichern, Abgleich mit der Plattform, eine andere Änderung am selben Pull Request in der App · manual
- [ ] Der Nutzer sieht dann am Formular, was sich geändert hat, mit dem fremden und dem eigenen Text, in Deutsch und Englisch. Er kann die fremde Fassung übernehmen oder seine behalten und danach speichern. Bis zur Wahl geht keiner der beiden Texte verloren.
  - Prüfung: review · Interaktion in der Oberfläche, mit Tastatur, 1200 und 720 px · manual
- [ ] Ändert sich die Akte nach der Wahl noch einmal, fragt Minimap erneut.
  - Prüfung: standard · Test mit einer zweiten Änderung von außen zwischen Wahl und Speichern · manual
- [ ] Hat sich an den drei Feldern nichts geändert, fragt Minimap nicht, auch wenn sich ein anderes Feld der Akte geändert hat. Dessen neuer Wert bleibt beim Speichern erhalten.
  - Prüfung: standard · Test mit einer Stufe, die von außen geändert wurde · manual

## Comments

26.12.2026 · Aus der Freigabeprüfung am Schnitt des zweiten Meilensteins des Umbaus (`.scratch/architecture/reviews/release-umbau-m2-schnitt.md`, Branch `pr-369/release`), dort Befund REL-154, vom Review als P0 (Datenverlust) eingestuft. Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `2c9c947ea`): die echte Seite im Test-DOM über dem echten Dienst mit echter Datei und echtem Git, nur der Kanal dazwischen war ersetzt. Auf beiden Ständen fehlten nach dem Speichern der fremde Absatz und der fremde Titel, mit und ohne die Ablehnung davor. Tickets, Abgleich und andere Änderungen in der App sind nur gelesen: Sie nehmen denselben Weg durch `save` und den Stand des Fensters.

26.12.2026 · Vorbild in der App: Der Entwurf der Board-Konfiguration merkt sich, wovon er ausging, und lässt bei einer Änderung von außen zwischen „Neu laden“ und „Weiter bearbeiten“ wählen (`src/renderer/src/composables/use-config-draft.ts`).

26.12.2026 · Kein Blocker. Verwandt ist [33](33-akte-laesst-sich-nur-einmal-aendern.md): Auch dort rät Minimap zum Neuladen, und es hilft nicht.
