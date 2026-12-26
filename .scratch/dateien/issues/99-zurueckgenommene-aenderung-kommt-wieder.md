# 99: Eine während des Sicherns zurückgenommene Änderung steht danach doch in der Datei

**What to build:** Nimmt der Nutzer eine Änderung zurück, während Minimap sie gerade sichert, und verlässt die Datei, bleibt die zurückgenommene Änderung in der Datei. Minimap fragt nicht und zeigt nichts an.

**Type:** bug

**Status:** needs-triage

## Was passiert

Nimmt der Nutzer eine Änderung zurück, während Minimap sie gerade sichert, und verlässt die Datei, bleibt die zurückgenommene Änderung in der Datei. Minimap fragt nicht und zeigt nichts an.

Das geschieht mit und ohne „Automatisch speichern“, also auch nach Cmd+S oder Strg+S. Es reicht, den Tab zu wechseln und ihn später zu schließen, den Tab gleich zu schließen, nur das Feld oder das Fenster zu schließen oder den Workspace zu wechseln. Der `*` in der Kopfzeile fehlt, sobald der Text wieder dem alten gleicht, obwohl das Sichern noch läuft.

Bleibt die Datei vorn, bis das Sichern fertig ist, geht nichts verloren. Dauert das Sichern aber mehr als eine Sekunde nach dem Zurücknehmen, sichert „Automatisch speichern“ den zurückgenommenen Text nicht mehr von selbst: In der Datei steht „EINS“, im Editor ungespeichert der alte Text, bis zur nächsten Eingabe oder bis zum Verlassen. Auch ein dritter Text, der nicht dem alten gleicht, wird richtig gesichert.

Ursache: `dirty` in `src/renderer/src/composables/use-edit-model.ts` vergleicht den Text mit dem Stand, von dem der Editor ausging. Der ändert sich erst, wenn das Sichern fertig ist. Bis dahin gilt der zurückgenommene Text als unverändert: Der Wächter meldet nichts Ungespeichertes, der Entwurf bleibt beim Wechsel des Tabs nicht erhalten, und das Schließen fragt nicht. Läuft in dieser Zeit die Frist von „Automatisch speichern“ ab, findet sie nichts zu sichern und beginnt nicht neu.

## Was passieren sollte

Solange gesichert wird, gilt auch der zurückgenommene Text als ungespeichert, wenn er von dem abweicht, was gerade geschrieben wird. Mit „Automatisch speichern“ sichert Minimap ihn nach, beim Verlassen und auch, wenn die Datei vorn bleibt. Sonst fragt es beim Verlassen wie bei jeder ungespeicherten Änderung.

## Schritte zum Nachstellen

Das Zeitfenster ist so lang wie das Sichern. Sicher trifft es ein Test, der das Schreiben anhält.

1. „Automatisch speichern“ einschalten und `c.txt` mit dem Inhalt „x“ in einem eigenen Tab öffnen.
2. Den Text durch „EINS“ ersetzen und eine Sekunde warten: Minimap beginnt zu sichern.
3. Solange das Schreiben dauert, den Text wieder auf „x“ setzen. Der `*` verschwindet.
4. Einen anderen Tab nach vorn holen, das Sichern abwarten und den Tab von `c.txt` schließen: keine Frage, in der Datei steht „EINS“.
5. Dasselbe ohne „Automatisch speichern“, in Schritt 2 mit Cmd+S oder Strg+S: gleiches Ergebnis.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Unit-Test von `createEditModel` mit angehaltenem Schreiben, dazu ein Test über die Vorschau mit Wechsel und Schließen des Tabs · manual
- [ ] Mit „Automatisch speichern“ steht nach dem Verlassen der zurückgenommene Text in der Datei, ohne Rückfrage.
  - Prüfung: review · Test je Weg: Tab wechseln und später schließen, Tab gleich schließen, Feld schließen, Fenster schließen, Workspace wechseln · manual
- [ ] Bleibt die Datei mit „Automatisch speichern“ vorn, steht der zurückgenommene Text danach ohne weitere Eingabe in der Datei, auch wenn das Sichern länger dauert als die Frist.
  - Prüfung: standard · Test mit angehaltenem Schreiben über mehr als eine Sekunde nach dem Zurücknehmen · manual
- [ ] Ohne „Automatisch speichern“ fragt Minimap beim Schließen und beim Wechsel des Workspace. „Speichern“ schreibt den zurückgenommenen Text, „Abbrechen“ lässt ihn im Editor.
  - Prüfung: review · Test je Weg (dieselben wie oben) und Antwort, nach Sichern mit Cmd+S · manual
- [ ] Der `*` bleibt zu sehen, solange gesichert wird und der Text im Editor nicht der ist, der gerade geschrieben wird.
  - Prüfung: standard · Test der Kopfzeile während des Sicherns · manual
- [ ] Scheitert das Sichern, während der Text wieder dem in der Datei gleicht, ist danach nichts ungespeichert, und das Schließen fragt nicht.
  - Prüfung: standard · Test mit scheiterndem Schreiben · manual

## Comments

26.12.2026 · P0 (Datenverlust) nach dem Review. Befund ENTWURF-2 aus `.scratch/architecture/reviews/entwuerfe-aus-main.md` (Branch `pr-369/reviews`), gefunden bei der Prüfung von oberflaechen-architektur/23. Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `824affba3`), beide Male mit demselben Ergebnis: die echte Anordnung mit echter Vorschau und echten Stores im Test-DOM, ersetzt war nur der Hauptprozess mit der Platte. Für das Fenster lief dort nur `confirmLeave('all')`, die Prüfung vor dem Schließen, mit „Automatisch speichern“ an; das sofortige Schließen des Tabs nur nach Cmd+S ohne „Automatisch speichern“. Nicht geprüft ist die echte App.

26.12.2026 · Weiter als der Befund: Es geschieht auch ohne „Automatisch speichern“ nach Cmd+S und ohne vorherigen Wechsel des Tabs.

26.12.2026 · Vorschlag aus dem Review, auf `main` ausprobiert: In `dirty` zählt der Text während des Sicherns immer als ungespeichert (`|| saving.value`). Danach steht mit „Automatisch speichern“ nach Wechsel und Schließen „x“ in der Datei, ohne fragt Minimap. Die 248 vorhandenen Tests zu Editor, Vorschau und Rückfrage blieben grün. Der Vorschlag hält auch einen Text für ungespeichert, der genau dem gerade geschriebenen gleicht; ob das ohne „Automatisch speichern“ beim Schließen eine unnötige Rückfrage bringt, gehört zur Umsetzung.

26.12.2026 · Regeln dazu: [12](12-ungespeicherte-aenderungen-nicht-verlieren.md), [14](14-automatisch-speichern.md), Entscheidung 21 in `.scratch/app-rahmen/specs/tabs.md`, A16 im Plan „App-Rahmen als reine Hülle“ (`.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`, noch nicht in `main`). A16 in `zielarchitektur.md` ist eine andere Anforderung.

26.12.2026 · Kein Blocker. oberflaechen-architektur/23 (Branch `pr-357/oberflaechen-architektur-23`, PR #357) ändert an `use-edit-model.ts` nur einen Kommentar; auf dessen Stand (`d338617e6`) tritt der Fehler ebenso auf. Ähnlich, aber eine andere Stelle, ist dort RAHMEN23-7: hin und zurück getippter Text beim Nachsichern. Unabhängig ist auch [98](98-speichern-beim-schliessen-schreibt-aelteren-text.md).

26.12.2026 · Nach der Prüfung des Tickets ergänzt und selbst nachgestellt auf `main` (`b7c74b58d`), mit echten Stores und echtem Editor-Modell, das Feld der Vorschau und die Platte nachgebaut: Tab gleich schließen, Feld schließen, `confirmLeave('all')` für das Fenster und Wechsel des Workspace, je mit und ohne „Automatisch speichern“, dazu die abgelaufene Frist bei einer Datei, die vorn bleibt. Überall steht „EINS“ in der Datei, ohne Frage. Mit `|| saving.value` steht in allen neun Fällen „x“ darin, ohne „Automatisch speichern“ nach der Rückfrage und „Speichern“.
