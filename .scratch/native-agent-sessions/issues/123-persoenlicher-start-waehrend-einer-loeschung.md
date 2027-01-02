# 123: Persönlicher Chat kann nach Löschung seines Arbeitsstands starten

**What to build:** Im Dialog „Neue Session“ kann der erste persönliche Chat-Auftrag ohne Anhang starten, obwohl das Fenster die endgültige Löschung des zuvor zugeordneten Arbeitsstands schon während des Umbenennens verarbeitet hat.

**Type:** bug

**Status:** needs-triage

Bezug zu [72 · Löschen und Rücksicherung](72-arbeitsstand-loeschen.md). Der Versand aus einem PR-Entwurf mit eigener Prüfung der Zuordnung vor dem Start gehört zu [122](122-endgueltig-geloeschte-arbeitsstaende-ausblenden.md#comments).

## Was passiert

Im Dialog „Neue Session“ kann der erste persönliche Chat-Auftrag ohne Anhang starten, obwohl das Fenster die endgültige Löschung des zuvor zugeordneten Arbeitsstands schon während des Umbenennens verarbeitet hat.

## Was passieren sollte

Soll der bereits angeforderte Start ohne Anhang weiterlaufen, wenn sein Schreibziel vor dem Versand endgültig gelöscht wurde, oder soll der Nutzer erneut entscheiden? Empfehlung: Den Versand beim konkret verlorenen Ziel anhalten, den eingegebenen Auftrag im Startdialog behalten und „Quelle gelöscht“ ohne früheren Namen anzeigen. Erst nach Wahl eines gültigen Ziels oder ausdrücklichem Weiterarbeiten ohne Kontext senden, falls die Produktentscheidung diese Möglichkeit vorsieht. Ein schon beim Anbieter begonnener Auftrag fällt außerhalb dieses Ablaufs.

## Schritte zum Nachstellen

1. Zwei Fensterzustände desselben Projekts mit aktiviertem Pull-Request-Modul verwenden. Im Desktop dazu den Hauptcheckout und eine verknüpfte Arbeitskopie mit demselben Git-Anker öffnen. Dem persönlichen PR gehört ein offener Arbeitsstand A mit einem eindeutigen Beispielnamen und einem nichtleeren Grundkontext. Im Fenster des Hauptcheckouts in „Neue Session“ einen startbereiten nativen Chat in der persönlichen Arbeitskopie wählen, ohne Rolle oder Anweisungsvorlage. Einen Namen und einen kurzen Beispielauftrag ohne Leerraum an den Rändern eingeben.
2. Auf „Starten“ klicken. In einer Probe mit kontrollierten Antworten die Antwort auf `api.native.rename` zurückhalten. Den Haltepunkt erst erreichen lassen, wenn `personal.attach` im ersten Fenster erfolgreich war und der betreffende Session-Eintrag dem Arbeitsstand A zugeordnet ist. Das Schreibziel im Bestand der Arbeitsstände prüfen und den nichtleeren Grundkontext in der Vorschau nachweisen. Die Verknüpfung der Session mit der PR-Akte ist ein eigener Eintrag. Bis dahin darf kein `api.native.start` eingegangen sein.
3. Im Fenster der verknüpften Arbeitskopie den Umfang nach dieser Zuordnung lesen und A endgültig löschen. Die Arbeitskopie für die Probe behalten. Warten, bis das erste Fenster `onDeleted` verarbeitet hat und das Ziel der neuen Session im Chat-Store als entfernt gilt. Im Bestand prüfen, dass Lesen von A `not-found` ergibt.
4. Die erfolgreiche Antwort auf `rename` freigeben. Auf diesem Stand ist ein `api.native.start` für dieselbe Session mit demselben eingegebenen Auftrag, `references: []` und ohne `workContext` zu erwarten. Den Aufruf mitzählen. Beim nachgebildeten Anbieter den Auftrag mit der Eingabe vergleichen und prüfen, dass weder der Beispielname noch der Grundkontext von A aus dem Bestand ankommen. Anschließend erneut prüfen, dass A fehlt und sein Schreibziel und seine Vorschau nicht zurückkehren.

Für die Wiederholungsprobe in einem frischen Testprojekt und Profil mit gültiger Zuordnung des persönlichen PR zum Ausgangsstand die Schritte 1 bis 3 erneut ausführen. Die ausstehende Umbenennungsantwort nach dem Löschen als Ablehnung freigeben. Im offenen Dialog mit unverändert gewähltem Ordner erneut starten. So verwendet der Dialog die schon geöffnete Session. Scheitert dagegen erst die Übersicht nach angenommenem Auftrag, darf die Wiederholung keinen zweiten Versand auslösen.

## Abnahmekriterien

- [ ] Ein Test mit verzögerter Umbenennungsantwort stellt den Ablauf vor der Korrektur nach. Nach der Korrektur bestehen der Test und die Schritte oben mit dem beschlossenen Verhalten. Hält der Versand an, bleibt der Auftrag im Dialog.
  - Prüfung: standard · zwei Fensterzustände mit kontrollierter Antwort auf das Umbenennen und nachgebildetem Anbieter · manual
- [ ] Ohne bestätigte Löschung des gewählten Ziels bleibt der bisherige Versand möglich. Das gilt bei Abbruch der Löschfrage, bei einer abgelehnten Bestätigung, bei der Löschung eines anderen Stands und beim Start ohne Arbeitsstand. Ohne Rolle und ohne Auftragstext erfolgt kein Versand. Eine abgelehnte Umbenennung startet ebenfalls keinen Auftrag.
  - Prüfung: standard · Startaufrufe und übergebenen Auftrag in den Gegenproben erfassen · manual
- [ ] Der Start stellt weder den gelöschten Stand noch seine Zuordnung wieder her und sendet weder seinen Namen noch seinen Inhalt aus dem Bestand. Bei erneutem Startversuch wird ein entferntes Ziel nicht aus der bereits geöffneten Session übernommen.
  - Prüfung: standard · Bestand und Startdaten nach der Löschung sowie beim erneuten Versuch prüfen · manual

## Comments

- 28.12.2026 · Statischer Befund bei der Prüfung von 122 auf `0e26abc678`. `use-native-start.ts` (Z. 240–252) ermittelt das Ziel, öffnet die Session und wartet auf `personal.attach`. `personal-target.ts` (Z. 202–215) prüft `contexts.blocks` nach der Arbeitsstandzuordnung und verknüpft gegebenenfalls den persönlichen PR. Danach wartet `prepare` in `use-native-start.ts` (Z. 259–269) auf die Umbenennung und ruft `send` auf, ohne das Ziel erneut zu prüfen. Beim Wiederholen bleibt `opened` für denselben Ordner erhalten.
- `work-context-deletion.ts` (Z. 84–85, 122–126) gibt die Löschmeldung an den Chat-Store weiter. `work-context-sessions.ts` (Z. 91–115, 168–175) entfernt den Zielverweis und sperrt einen Versand, der `blocks` abfragt. Der persönliche Start fragt dort nach dem Umbenennen nicht mehr ab. `native-start.ts` (Z. 17–25, Renderer-Store) sendet ohne `workContext`. Ohne diesen Anhang lässt die Grundkontextprüfung in `src/main/work-contexts/sessions.ts` (Z. 216–221) den Auftrag unverändert durch.
- Der mögliche Effekt ist ein Lauf ohne das erwartete Schreibziel. Der Codebefund belegt keine Offenlegung von Inhalten aus dem gelöschten Stand. Der länger bestehende Ablauf ist separat zur Triage erfasst. Eine Produktentscheidung und ein Laufzeitnachweis stehen aus.
