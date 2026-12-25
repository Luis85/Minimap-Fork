# Freigabe: Ansage, Ladezustand und Fokus der Dialoge (73 bis 75)

Geprüfter Commit: `f7e1724df` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteile:** Produkt nicht frei · UX frei · Architektur nicht frei. Das Gesamturteil steht in der [Übersicht](release-uebersicht.md).

## Produkt: nicht frei

Das Paket ist klein, ruhig und mit alten Daten verträglich, aber am Commit f7e1724df ist NACHARBEIT-3 offen: Im Feld einer Shell geht nach „Terminal schließen“ und „Abbrechen“ das Weitertippen verloren. Das ist ein Rückschritt aus Ticket 74 selbst, von mir am Commit nachgestellt. Die Behebung 931bd6965 liegt auf pr-357/stand (dort sind die Fokus-Tests grün), ist hier aber nicht enthalten; mit ihr ist aus Produktsicht nichts Aufhaltendes mehr offen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Bringt das Paket den Plan voran | ja | Die Tickets setzen die Entscheidungen 11 und 12 aus specs/komponenten-bibliothek.md um, dem Schwesterplan des App-Rahmens, dazu Entscheidung 6 („der Fokus kehrt nach einem Dialog zurück“). Die Regel steht in DESIGN.md:153 und .impeccable/design-full.md:200, die Verweise in docs/howto/dialog.md und docs/howto/ansicht-im-hauptbereich.md, der Satz zu LoadingNotice in AGENTS.md. Die Vorgabe returnFocus: true steht in ModalDialog.vue. Am Commit gezählt: 109 Dialoge, 28 ohne eigene Angabe; diese 28 bekommen die Vorgabe. |
| 2. Für sich nutzbar, auch ohne spätere Stufen | nein | 73 und 75 sind reine Doku und sofort gültig. Ticket 74 wirkt ohne spätere Stufen, bringt am Commit aber einen Rückschritt mit: In einer Shell mit laufendem Programm liegt der Fokus nach ⋯ „Terminal schließen“ und „Abbrechen“ auf ⋯ statt im Terminal. Nachgestellt in einer Wegwerfkopie des Commits mit dem Test aus 931bd6965: rot (Zeile 87, Fokus auf dem Knopf .pane-more). Mit returnFocus: false, also dem Verhalten vor Ticket 74, ist derselbe Fall grün. Für Sessions ist es behoben: TerminalPane.dialog-focus.test.ts 4 von 4 grün, ModalDialog.test.ts 10 von 10 grün. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Die Merges ddca2ee20, bb2cbd45f, b1b9b7c09 und 3418c964c ändern unter src/ nur den Renderer. git diff merge-base..HEAD über src/main, src/shared und src/preload ist leer: keine Hooks, keine Konfiguration eines Anbieters, keine geänderten Aufrufe. |
| 4. Vorsichtig mit laufender Arbeit | ja | Kein Weg schreibt neu in eine Session, keiner beendet etwas von selbst; „Abbrechen“ lässt das Programm laufen (agreesToClose in stores/shells.ts). In der Shell gehen Tasten verloren, sie landen aber in keinem falschen Terminal. Der Sprung in eine andere Session über die rechte Leiste ist nach dem Review älter als das Paket und hat das Bug-Ticket terminal/74. |
| 5. Ruhig | ja | Keine neue Meldung, Bewegung oder Farbe. Die Regel in DESIGN.md behält role="alert" den Antworten auf eine Aktion des Nutzers vor, Hintergrund bleibt role="status". Der Fokus kehrt still zurück, statt auf body zu fallen. |
| 6. Status auch als Wort | ja | Das Paket ändert kein Statuswort. LoadingNotice.vue zeigt den Text (label) neben dem Kreis, der Kreis ist aria-hidden, die Zeile trägt role="status". AGENTS.md und beide Rezepte verlangen das label aus dem Katalog. |
| 7. Brechende Änderungen in docs/breaking-changes.md | entfällt | Es gibt keinen Bruch: Weder Befehls-ID, Einstellungsschlüssel, Dateiformat noch Host-API ändern sich. ModalDialog kommt unter packages/ und in docs/erweiterungen* nicht vor, ist also kein Teil der Schnittstelle für Erweiterungen. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | ja | Ticket 74 nennt den Fokusverlust der Shell als Rückschritt aus diesem Ticket, „wird hier behoben, bevor das Ticket in die Prüfspalte geht“, dazu die Lücke bei „Create prototype …“ im Studio. Alle Kriterien der drei Tickets sind ungehakt, der Status ist ready-for-agent. Die Ausgangswerte habe ich nachgezählt, sie stimmen: 342 Fehlertexte in 301 Dateien (198, 61, 82, 1; davon 16 in einem Element mit Rolle) und 92 Dateien mit Ladezustand ohne LoadingNotice. |
| 9. Gespeicherte Daten bestehender Nutzer verträglich | ja | Verglichen mit der Merge-Basis von origin/main (bd8fa8bdc): Zugriffe auf localStorage und sessionStorage gleich, die 50 Schlüssel 'minimap…' gleich, src/shared (mit stored-layout, settings) und src/main ohne Diff. In den geänderten Zeilen unter src steht kein Speicherzugriff. |
| Kriterien 73, 74, 75 und A21 (Produktsicht) | ja | 73 und 75 ändern kein src/ (Diff je Merge). Befund zu 74 mit sechs Dialogen steht im Ticket, die Vorgabe ist abwählbar und im Komponententest geprüft. A21: Über den ganzen Baum gegen die Merge-Basis ist keine expect(-Zeile entfernt oder geändert (Zählung 0). Die sechs Dialoge der Live-Tabelle sind Angaben des Tickets, nicht von mir wiederholt. |

### NACHARBEIT-3 · P2 · hält auf: Shell: Nach „Terminal schließen“ und „Abbrechen“ geht das Weitertippen verloren

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:116 (paneHolds über .shell-pane), ausgelöst durch die Vorgabe returnFocus: true in src/renderer/src/components/ui/ModalDialog.vue:36
- **Grund:** Am Commit offen und selbst nachgestellt: Der Fokus liegt nach „Abbrechen“ auf ⋯, das Terminal bekommt keine Tasten. Mit der alten Vorgabe ist derselbe Fall grün. Hält auf, weil das Paket den Fokus verbessern soll und ihn hier gegenüber main verschlechtert, mitten in einer laufenden Shell, also in der täglichen Arbeit. Ticket 74 verlangt die Behebung selbst, bevor es in die Prüfspalte geht.
- **Vorschlag:** 931bd6965 von pr-357/stand in den Stand nehmen (git merge-base bestätigt: nicht enthalten). Mit dessen drei Quelldateien sind ShellTerminal.dialog-focus.test.ts (2) und TerminalPane.dialog-focus.test.ts (4) grün, von mir ausgeführt. Danach einmal in der laufenden App nachsehen; das Ticket sagt dort selbst „In der App nicht geprüft“.

### NACHARBEIT-2 · P2 · hält nicht auf: Das Terminal nimmt dem Knopf ⋯ des Rahmens über den Klassennamen den Fokus

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts:80-92
- **Grund:** Am Commit offen, am Code bestätigt. Für den Nutzer ohne falsche Wirkung, aber eine Kopplung, die keine Importliste sieht und die der Plan (A8) dem Rahmen zuschreibt.
- **Vorschlag:** Kommt mit 931bd6965: Die Entscheidung liegt dann als menuToRelease im reinen Modul, und Ticket 22 nennt die Stelle für den Ansichts-Vertrag.

**Nicht geprüft:**

- Laufende App (npm run live) und die Tabellen der Tickets dazu: nicht wiederholt, der Fokusbefund ist im Komponententest nachgestellt
- E2E, macOS, Windows, echte Screenreader
- Zusammenspiel mit main (#333, #378): Die beiden neuen Importe des Rahmens betreffen dieses Gebiet nicht; der auf main neu hinzugekommene ModalDialog bekommt die neue Vorgabe, sein Fokus danach ist nicht geprüft
- Fokus nach dem Schließen für die übrigen der 28 Dialoge ohne eigene Angabe (Git, Browser, Studio, Erweiterungen)
- NACHARBEIT-N1 und N2: betreffen menuToRelease und ShellTerminal.dialog-focus.test.ts, die es an diesem Commit noch nicht gibt; sie gelten erst mit 931bd6965
- Befunde V1 bis V6, B1, B2 und IMPORTEURE-1 bis 6 sowie NACHARBEIT-1: gehören zu den Tickets 03, 07, 16, 17 und 18, nicht zu diesem Paket

## UX: frei

Alle Kriterien der Tickets 73, 74 und 75 sind am Commit f7e1724df erfüllt, und rund 40 Dialogwege sind in der laufenden App mit der Tastatur geprüft. Offen ist ein bestätigter kleiner Rückschritt (NACHARBEIT-3): Nach „Terminal schließen“ und Abbrechen in einer Shell gehen die nächsten Tasten verloren; das hält nicht auf, die fertige Behebung 931bd6965 sollte aber mitkommen, und Ticket 74 darf vorher nicht in die Prüfspalte. Nicht neu gegenüber main: Dialoge, die aus einem Zeilen- oder Plus-Menü im Studio oder im Feature Backlog aufgehen, lassen den Fokus weiter ins Leere fallen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Ticket 74: Vorgabe `returnFocus: true` in src/renderer/src/components/ui/ModalDialog.vue, `:return-focus="false"` wählt sie ab. In der laufenden App landet der Fokus auf dem Auslöser: Autopilot, Schnellstart, Neues Epic, Neues Feature, Projekt einrichten, Preise konfigurieren, Token erneuern (Esc und Ja), ENVIRONMENT.md anlegen, Designsystem wählen, Session zuordnen, Bereich eingeben, Eigene Größe. Gegenprobe mit der alten Vorgabe, nur im geladenen Modul umgestellt: Neues Epic fällt auf body. Tickets 73 und 75: Regel in DESIGN.md:153 und .impeccable/design-full.md, Verweise in docs/howto/dialog.md und docs/howto/ansicht-im-hauptbereich.md, Satz in AGENTS.md:37. Ihre Merges ändern nichts unter src/. Beide Zählskripte liefern genau die Zahlen der Kommentare (198/61/82 und 92 Dateien). |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Lädt: Das Studio zeigt Kreis und „Wird geladen …“ (04-studio.png); LoadingNotice.vue trägt `role="status"`. Fehler: „Dev-URL hinzufügen“ mit ftp://x zeigt „Not an http address“ mit `role="alert"`, der Fokus steht im Adressfeld (81-fehler.png). Gesperrt: „Speichern und öffnen“ ist ohne Adresse gesperrt. Leer: Kosten ohne Tokens (51-kosten.png). Das Paket ändert an diesen Zuständen keinen Code. |
| 3. Tastatur und Fokus | ja | Die Kriterien von Ticket 74 sind erfüllt. 75 Testdateien (522 Tests: ModalDialog, TerminalPane.dialog-focus, Ordner dialogs und studio) sind grün. Sessions in der App: ⋯ „Umbenennen“ (Esc, Abbrechen), ⋯ „Beenden“ (Esc, Abbrechen) und „Session beenden“ aus dem Baum führen ins Terminal zurück, das getippte Zeichen kam in der nachgebauten Session an. Kachel ✎ und ■ gehen an den Knopf zurück. Nach dem Anlegen eines Features steht der Fokus auf der Überschrift. Einschränkung: NACHARBEIT-3 besteht am Commit noch und ist als P2 gewertet, siehe Befund. |
| 4. Schmale Breite | ja | Bei 720 × 700: „New epic“ und „Configure prices“ passen ins Fenster und rollen innen, der Fokus geht an den Auslöser zurück (74-schmal-danach.png, 75-schmal-preise.png). Kein CSS im Paket geändert. |
| 5. Hell und dunkel | entfällt | Die vier Merges (ddca2ee20, bb2cbd45f, b1b9b7c09, 3418c964c) ändern weder CSS noch Farben; an Komponenten ist nur ModalDialog.vue geändert, dort nur Script und Kommentar. Die App ist dunkel (`color-scheme: dark` in tokens.css:55); hell gibt es nur in der Leseansicht für Dokumente. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | `git diff --name-only 9b82e546e f7e1724df -- src/shared/i18n` ist leer: keine neuen oder geänderten Texte. Die Dialoge sind auf Deutsch und auf Englisch geöffnet, ohne gemischte Sprache. |
| 7. Status auch als Wort | ja | In den Bildern stehen „läuft“, „frei“, „beendet“ und „braucht dich“ neben dem Punkt (26-menu.png, 31-session.png, 32.png). Das Paket ändert keinen Status. |
| 8. Befehle: Fehlertexte, Exitcodes, Verständlichkeit | entfällt | Die vier Merges ändern keinen npm- oder CLI-Befehl. Neu sind nur zwei Zählskripte unter .scratch/oberflaechen-architektur/research/, beide laufen durch. |

### NACHARBEIT-3 · P2 · hält nicht auf: Shell: Nach „Terminal schließen“ und Abbrechen gehen die nächsten Tasten verloren

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:116 (paneHolds), Ursache src/renderer/src/components/ui/ModalDialog.vue (Vorgabe returnFocus)
- **Grund:** In der App nachgestellt, mit Tastatur und mit Maus: In einer Shell läuft `sleep 500`, dann ⋯, „Terminal schließen“, Esc oder Abbrechen. Der Fokus bleibt auf ⋯, „abc“ kommt nicht in der Shell an, und „ls“ mit Enter öffnet das Menü (21-shell-danach.png, 23-shell-enter.png). Mit der alten Vorgabe steht der Fokus danach im Terminal und „abc“ kommt an (62-alt-shell.png); es ist also ein Rückschritt gegenüber main. Er hält nicht auf: Kein Kriterium ist verfehlt, denn AskDialog setzte `return-focus` vorher nicht. Es gehen keine Daten verloren, keine Taste landet in einem falschen Terminal, ein Klick ins Terminal genügt, und der Fall tritt nur auf, wenn man das Schließen bei laufendem Programm abbricht.
- **Vorschlag:** 931bd6965 mitnehmen; der Commit liegt schon auf fork/pr-357/stand. Ticket 74 verlangt die Behebung vor der Prüfspalte, darum vorher dort nichts abhaken.

### NACHARBEIT-2 · P2 · hält nicht auf: Das Terminal nimmt einem Knopf des Rahmens über Klassennamen den Fokus

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts:82-92
- **Grund:** Am Commit offen. Es ist eine Frage des Aufbaus. In der App hat es keine falsche Wirkung: Nach „Umbenennen“ und „Beenden“ kam jedes getippte Zeichen in der richtigen Session an.
- **Vorschlag:** Mit 931bd6965 erledigt (`menuToRelease` in terminal-focus.ts), der Rest gehört zum Ansichts-Vertrag in Ticket 22.

### REL-74 · P2 · hält nicht auf: Dialoge aus Zeilen- und Plus-Menüs lassen den Fokus auf body fallen

- **Stelle:** src/renderer/src/composables/use-menu-focus.ts:10-16 mit src/renderer/src/components/ui/ContextMenu.vue (choose); betroffen sind StudioPanel.vue, StudioDesignSystems.vue und FeatureRows.vue
- **Grund:** In der App mit der Tastatur nachgestellt. Im Studio: „Session zuordnen …“, „Designsystem wählen …“, „Entfernen“ (Prototyp), „Duplizieren …“, „Löschen …“, „DESIGN.md importieren …“, „Dev-URL hinzufügen …“. Im Backlog: „Feature bearbeiten …“ und „Epic …“ aus ⋯ der Karte. Nach Esc steht der Fokus jedes Mal auf body. Der Menüpunkt ist beim Öffnen des Dialogs schon weg, und `focusMenuOpener` gibt den Fokus bei offenem Dialog bewusst nicht zurück. Die neue Vorgabe greift hier deshalb nicht. Kein Rückschritt: „Feature bearbeiten …“ verhält sich mit der alten Vorgabe gleich, und der Menü-Code ist gegenüber origin/main unverändert. docs/howto/dialog.md nennt den Fall und überlässt ihn dem Aufrufer, aber keiner dieser Aufrufer setzt den Fokus. Die Befundtabelle in Ticket 74 führt WorkflowDialog als gelöst; das gilt nur für die Knöpfe.
- **Vorschlag:** Eigenes Ticket: Das Menü gibt den Fokus erst an seinen Öffner zurück und führt danach die Wahl aus. Dann merkt sich der Dialog die richtige Stelle, und alle Menüs sind an einer Stelle behoben. Ein Test je Menü mit `browserFocus`.

### REL-75 · P2 · hält nicht auf: „Neue Session …“ und „Aus Beschreibung …“ im Studio wechseln die Seite; nach Abbrechen steht man in „Sessions“ ohne Fokus

- **Stelle:** src/renderer/src/components/studio/StudioPrototypeDesignSystemBar.vue:83 (apply.newSession)
- **Grund:** In der App gesehen: Der Klick verlässt das Studio, bevor der Dialog aufgeht. Nach Esc zeigt der Hauptbereich „Sessions“, und der Fokus steht auf body (13.png). Älter als das Paket: NewSessionDialog setzte `return-focus` schon vorher. Ticket 74 nennt den Fokusverlust im Kommentar, aber nicht den Seitenwechsel, und verweist auf kein Folgeticket.
- **Vorschlag:** Folgeticket: den Dialog über dem Studio öffnen und die Ansicht erst nach dem Start der Session wechseln.

### REL-76 · P2 · hält nicht auf: Nach dem Löschen eines Designsystems steht der Fokus auf body

- **Stelle:** src/renderer/src/components/studio/StudioDesignSystemDeleteDialog.vue
- **Grund:** In der App gesehen: „Löschen …“ bestätigt, die Zeile ist weg, der Fokus bleibt auf body (71-en-hell-nach.png). docs/howto/dialog.md verlangt, dass in diesem Fall der Aufrufer ihn setzt. Schon vor dem Paket so, denn der Dialog hatte kein `return-focus`.
- **Vorschlag:** Im selben Folgeticket: Fokus auf die nächste Zeile oder auf die Überschrift „Designsysteme“.

**Nicht geprüft:**

- Kein echter Screenreader: Ansagen nur an Rolle und Text im DOM geprüft.
- macOS und Windows nicht geprüft, alle Befunde stammen von Linux unter Xvfb.
- Dialoge, die einen Remote oder eine Störung brauchen, nicht geöffnet: GitDivergedDialog, GitRemoteDialog, ExtensionTrustDialog, WorktreePrepareDialog, ClaudeTroubleshootDialog, LinkQuestionDialog, NativeMailDialog, McpProjectDiff, StudioCheckDialog, ElementListDialog.
- Die Behebung 931bd6965 nur am Code gelesen, nicht in der App ausprobiert.
- terminal/74 (Fokus springt in die andere Session, wenn eine in der rechten Leiste steht) nicht nachgestellt; älter und mit eigenem Ticket.
- Zusammenspiel mit main (#333, #378) nicht geprüft.
- Zwischenfall: Beim ersten „Fortsetzen“ startete die App das echte Claude Code (2.1.358) statt der Nachbildung, weil ihre Login-Shell einen anderen Suchpfad hatte. Es lief im eigenen Testprofil, ich habe keine Eingabe gesendet und es sofort über die App beendet. Ob es beim Start selbst Anfragen an den Dienst stellte, ist nicht geprüft. Danach lief nachweislich nur die Nachbildung.
- Bilder liegen unter Bild rahmen-dialoge/.

## Architektur: nicht frei

Die Architektur trägt: 356 statt 389 Importe des Rahmens in Bereiche, alle geprüften Regeltests und quality:static sind grün, und die Gegenprobe schlägt an. Es hält NACHARBEIT-3: Nach „Terminal schließen“ und „Abbrechen“ in einer Shell bleibt die Tastatur auf dem Menüknopf statt wie auf main im Terminal; Ticket 74 verlangt die Behebung selbst, sie liegt als 931bd6965 auf pr-357/stand, aber nicht in diesem Commit. Neu ist, dass main seit #351 (50b7e5796) beim Abgleich zusätzlich einen Typfehler und drei weitere Importe des Rahmens bringt.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Zielbild „reine Hülle“ näher als auf main | ja | Mit derselben Rechnung (frameIntoUnlisted, classes.json des Commits) gezählt: Merge-Basis bd8fa8bdc 389 Importe des Rahmens in Bereiche aus 137 Dateien, origin/main (50b7e5796) 394, dieser Commit 356 aus 119 Dateien; Komponenten 57 auf 56, Importe der reinen Module unter frame/ 31 auf 29, dazu 13 Fachdateien. Drei Zeilen sind neu (stores/drag, use-recent-opens, use-sidebar-actions nach stores/session-panes), sie ersetzen je eine nach stores/terminals. Gegenrichtung: 492 auf 500 Importe von Rahmen-Stores; 7 der 8 neuen entstehen durch das Teilen von stores/terminals.ts, einer ist V4. |
| 2. Berührte Anforderung A21: „In den Stufen 0 bis 5 wird gegenüber main keine expect(-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E, außer für die Gruppe ‚Immer an‘ …“ | ja | git diff -M50 über tests/: keine entfernte oder geänderte Zeile mit expect(. Einzelheiten und zwei geänderte Erwartungswerte unter Punkt 6. |
| 2. Berührte Anforderungen an M1: A13 (Liste der Klassen), A1 (Ratsche), A17 (Liste der Importeure) | ja | A13 und A1: rahmen-liste.test.ts 53 von 53 grün, 369 Zeilen (356 Importe, 13 Fachdateien), quality:static meldet „356, auf den Ausgangslisten: 356“. A17: importeure-der-rahmen-stores.test.ts 16 von 16 grün, 500 Zeilen, 500 Importe; scharf erst mit Ticket 25 (Entscheidung 53). |
| 2. A6 „Kein sichtbarer Unterschied bis Stufe 6 …“ | nein | A21 ist laut Plan die Prüfung für A6, der Beleg ist erst ab M2 fällig. Trotzdem weicht das Verhalten von main ab: NACHARBEIT-3, durch Ausführen bestätigt (siehe Befund). |
| 2. Kriterien Ticket 73 | ja | DESIGN.md und .impeccable/design-full.md tragen „The Error Announcement Rule“, gleich mit Entscheidung 11; beide Rezepte verweisen darauf; Skript nachgefahren: 342 Fehlertexte, alert 198, status 61, ohne 82, wie im Kommentar; Merge ddca2ee20 ändert nichts unter src/. |
| 2. Kriterien Ticket 74 | ja | Tabelle mit sechs Dialogen im Kommentar; ModalDialog.vue mit returnFocus: true als Vorgabe und Abwahl; ModalDialog.test.ts, TerminalPane.dialog-focus.test.ts und alle Tests unter components/dialogs grün (44 Dateien, 412 Tests im selben Lauf); docs/howto/dialog.md nennt die Vorgabe. Die Zusage im letzten Kommentar (Shell-Feld „wird hier behoben“) ist an diesem Commit nicht eingelöst. |
| 2. Kriterien Ticket 75 | ja | Beide Rezepte und AGENTS.md („Conventions“) nennen ui/LoadingNotice.vue; Skript nachgefahren: 92 Dateien, 79 Ladetexte in 76 Dateien, 17 Kreise in 16 Dateien, wie im Kommentar; Merge bb2cbd45f ändert nichts unter src/. |
| 3. Abweichung 1: Fenstervertrag ohne Operation | ja | git diff bd8fa8bdc HEAD -- src/main src/shared src/preload packages ist leer. |
| 3. Abweichung 2: Gesicht am Tor vorbei | ja | Kein Gesicht geändert, derselbe leere Diff. |
| 3. Abweichung 3: Stufe oder Merkmal fehlt | ja | Keine Operation geändert, derselbe leere Diff. |
| 3. Abweichung 4: zweiter Schreiber in eine Session | ja | src/main unverändert; im Renderer wechselt nur der Ort: Das Platzieren zieht nach stores/session-panes.ts, Anhängen und Fortsetzen bleiben in stores/terminals.ts; terminals-resume.test.ts und terminals.sessions.test.ts grün. |
| 3. Abweichung 5: Lauf am Harness vorbei, Eingriff ins Terminal | ja | Hauptprozess und geteilter Code unverändert, keine Hooks und keine Konfiguration von Agenten-Werkzeugen im Diff. |
| 3. Abweichung 6: neues core-Sonderrecht | ja | tests/lint/core-glieder-erlaubt.ts unverändert. |
| 3. Abweichung 7: Einstellung an der Schicht vorbei | ja | src/shared/settings.ts und src/main unverändert. |
| 3. Abweichung 8: Fenster im Kern | ja | src/main unverändert; grenzen.test.ts 57 von 57 grün. |
| 3. Abweichung 9: neuer Import des Rahmens in einen Bereich, oder ein Bereich nimmt einen Store des Rahmens | nein | Erste Hälfte erfüllt: kein neuer Importpfad außer den drei Ersatzzeilen auf stores/session-panes. Zweite Hälfte nicht: composables/use-native-references.ts importiert neu stores/drag.ts (V4, sessions.txt), behoben erst mit b620a65c8. Hält nicht auf, weil die Sperre erst am Ende von Stufe 1 scharf wird. |
| 3. Abweichung 10: feste Liste oder Beitrag nach Maß | ja | core-ribbon-areas.ts, frame/pages.ts, frame/layout.ts, frame/plugin-slots.ts, plugins/define.ts und src/shared/contract haben keinen Diff. |
| 3. Abweichung 11: Verhalten oder Gespeichertes still geändert | nein | Gespeicherte Namen und Schemata unverändert, keine expect(-Zeile entfernt. Das Verhalten im Shell-Feld ist aber geändert (NACHARBEIT-3); nicht still, denn Ticket 74 nennt es, aber offen. |
| 4. Schichten | ja | npm run quality:static Exit 0 (toter Code, Zyklen, drei Grenzläufe, Duplikate); grenzen.test.ts und zone-der-erweiterungen.test.ts (46) grün. stores/session-panes.ts kennt terminals.ts, umgekehrt nicht. |
| 5. Ausnahmelisten geschrumpft, kein Regeltest abgeschwächt | ja | Bestehende Ausnahmelisten (.fallowrc.jsonc, .fallowrc.main.jsonc, eslint.config.js, eslint-suppressions.json, core-glieder-erlaubt.ts) ohne Diff. proben.ts bekommt nur einen wahlfreien Parameter, RULE_TESTS wächst von vier auf sechs. Die neuen Listen sind mit LINES = 369 und der Zeilenzahl 500 gedeckelt. |
| 5. Gegenprobe: verbotener Import wird gemeldet | ja | In einer Kopie im Scratch: MainPages.vue nach stores/costs.ts macht rahmen-liste.test.ts rot, und der Lauf mit .fallowrc.frame.jsonc endet mit Exit 1 und nennt die Zeile. Derselbe Import samt neuer Zeile: „hat genau so viele Zeilen wie festgehalten“ rot. Neuer Import von stores/drag in use-autopilot-switch.ts: gemeldet, grün, wie Stufe 0 es verlangt. |
| 6. A21 gegen den Merge-Stand von main | ja | Gegen bd8fa8bdc und gegen origin/main im gemergten Baum (git merge-tree) je 1709 expect-Anweisungen der geänderten Dateien verglichen, auch über mehrere Zeilen. Zwei weichen ab, beide in tests/unit/scripts/check-push.test.ts: Der erwartete Name des Schritts heißt jetzt „…, ADR-Nummern, App-Rahmen)“. Begründung: Folge von Befund B1 (zwei Regeltests mehr in check:push), Werkzeug statt App, die Zeile mit expect( bleibt gleich, die Prüfung wird strenger. Sechs Testdateien sind mit ihrem Modul umgezogen, ohne geänderte Erwartung. E2E ohne Diff. |
| 7. Keine Doppelwege | ja | explorer/file-drag, sessions/split-view, terminal/alt-alone, explorer/fuzzy und frame/checkout-parts sind umgezogen, kein Import des alten Orts mehr; die Abfragen aus main-view.ts stehen nur in content-queries.ts; closePane nur in view-panes.ts; quality:static ohne toten Code und ohne blockierendes Duplikat. |
| 8. Zusammenspiel mit dem Umbau | ja | git merge-tree mit fork/pr-369/stand (f8775a86c): Konflikt nur in docs/architecture.md und docs/howto/entwicklungsbefehle.md, beide additiv; vue-tsc (tsconfig.web.json) auf dem gemergten Baum ohne Fehler. Der Umbau ändert 16 Dateien im Renderer, keine in den Ordnern des Rahmens (Regel 1). Von den geteilten Dateien fasst dieser Commit nur docs/architecture.md und GLOSSARY.md an. Er vergibt keine ADR-Nummer. |
| 9. Doku sagt, was gebaut ist | ja | docs/architecture.md beschreibt „Rahmen, gemeinsam, Bereich“, den dritten Lauf, beide Listen und die milde Sperre, wie gebaut. GLOSSARY.md führt „Ansicht“ und „Region“ als „noch nicht gebaut“ (Lücke siehe P2). Das ADR ist Ticket 14, vor Stufe 1 nicht fällig; adr-nummern.test.ts 11 von 11 grün. |
| Berührte Regeltests einzeln | ja | Grün: rahmen-liste (53), importeure-der-rahmen-stores (16), plugin-removal-list (7), adr-nummern (11), grenzen (57), zone-der-erweiterungen (46), feste-texte (5), typenpaket (5). |

### NACHARBEIT-3 · P2 · hält auf: Shell-Feld: Nach „Terminal schließen“ und „Abbrechen“ bleibt die Tastatur auf dem Menüknopf statt im Terminal

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:116 (paneHolds), ausgelöst durch die Vorgabe returnFocus in src/renderer/src/components/ui/ModalDialog.vue
- **Grund:** Durch Ausführen bestätigt: Der Test ShellTerminal.dialog-focus.test.ts aus pr-357/stand, Fall „Terminal schließen“, ist auf bd8fa8bdc grün, auf diesem Commit rot (document.activeElement ist button.pane-more) und auf pr-357/stand grün. Das ist ein Rückschritt gegenüber main, genau im Thema des Pakets: Wer das Schließen eines laufenden Programms abbricht, tippt danach nicht mehr ins Programm. Der Nutzer kann ihn nicht hinnehmen, weil A6 keinen sichtbaren Unterschied erlaubt und Ticket 74 an diesem Commit selbst sagt „Er wird hier behoben, bevor das Ticket in die Prüfspalte geht“. Die Behebung ist fertig und fehlt nur im Kandidaten.
- **Vorschlag:** 931bd6965 (Teil von a32b6cfaa auf pr-357/stand) in den Kandidaten nehmen und diesen neu prüfen. Damit sind auch NACHARBEIT-2 und V4 erledigt. Der Fokus ist laut Ticket in der laufenden App noch nicht geprüft.

### REL-77 · P1 · hält nicht auf: main ist mit #351 weiter: Der Abgleich bricht die Typprüfung und bringt fünf statt zwei neue Importe des Rahmens

- **Stelle:** src/renderer/src/composables/use-steered-views.ts:9 (nur auf main), src/renderer/src/components/frame/OperationStack.vue, src/renderer/src/composables/use-environment-followers.ts
- **Grund:** origin/main steht auf 50b7e5796 (#351), nicht mehr auf ddaeddabf. git merge-tree ist konfliktfrei, vue-tsc auf dem gemergten Baum meldet aber TS2305: use-steered-views.ts holt terminalOf aus frame/main-view, Ticket 04 hat es nach frame/content-queries verschoben. Zu den zwei bekannten Importen (workflows/halt, workflows/autopilot-template) kommen drei: OperationStack.vue nach AccessSuggestion.vue und nach stores/agent-steering, use-environment-followers.ts nach stores/agent-steering. Beide Regeltests der Listen sind dort rot, die Importeure auch wegen einer verwaisten Zeile (use-autopilot-switch.ts nach stores/notices). Der Branch pr-357/main-333 enthält #351 noch nicht. Der Commit für sich ist davon nicht betroffen.
- **Vorschlag:** Das Paket für den Abgleich um #351 erweitern: den Import auf frame/content-queries umstellen, die Importe lösen oder nach der Regel „die Listen wachsen nur durch main“ eintragen, danach die Typprüfung fahren. „Konfliktfrei“ in der Übergabe berichtigen.

### V4 · P2 · hält nicht auf: Der Composer (Bereich) importiert neu den Store drag des Rahmens

- **Stelle:** src/renderer/src/composables/use-native-references.ts:19, :42
- **Grund:** Am Commit offen: Die Zeile steht in store-importers/sessions.txt und fehlt auf der Merge-Basis. Das ist Abweichung 9, zweite Hälfte. Entscheidung 53 stellt die Sperre erst am Ende von Stufe 1 scharf.
- **Vorschlag:** b620a65c8 mit in den Kandidaten nehmen.

### NACHARBEIT-2 · P2 · hält nicht auf: Das Session-Terminal sucht den Menüknopf des Rahmens über Klassennamen und nimmt ihm den Fokus

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts:82-93
- **Grund:** Am Commit offen: closest('.fullscreen') und querySelector('.pane-more') mit blur(), die Entscheidung steht im watch statt im reinen Modul. Weder fallow noch die Listen sehen diese Kopplung. Das Verhalten ist richtig, der Ansichts-Vertrag kommt erst mit Stufe 1.
- **Vorschlag:** 931bd6965 zieht die Entscheidung nach terminal/terminal-focus.ts; die Kopplung selbst löst Ticket 22.

### REL-78 · P2 · hält nicht auf: Zwei Erwartungswerte in check-push.test.ts sind geändert, ohne Vermerk als Ausnahme von A21

- **Stelle:** tests/unit/scripts/check-push.test.ts:19 und :28
- **Grund:** Der erwartete Name des Schritts bekam „, App-Rahmen“. Im Wortlaut ist A21 gehalten, weil die Zeile mit expect( gleich bleibt, der Erwartungswert darunter aber nicht. Es geht um ein Werkzeug, nicht um die App, und die Prüfung wird strenger; darum kein Halt.
- **Vorschlag:** Die zwei Stellen im Kommentar von Ticket 17 als begründete Ausnahme nennen, damit M6 sie nicht neu klären muss.

### REL-79 · P2 · hält nicht auf: Der Glossareintrag „Region“ nennt den Stapel des Fensters nicht

- **Stelle:** GLOSSARY.md:789
- **Grund:** A2 führt nach Entscheidung 66 auch den Stapel des Fensters als Region; das Glossar nennt die Menge „geschlossen“ und lässt ihn aus. Der Eintrag ist als geplant gekennzeichnet, der Beleg zu A2 ist erst an M5 fällig.
- **Vorschlag:** Den Stapel des Fensters mit seiner Grenze (nur Kern-Erweiterungen, nur Freigabe-Anfragen) ergänzen, spätestens mit dem ADR aus Ticket 14.

**Nicht geprüft:**

- Fokus der Dialoge in der laufenden App; NACHARBEIT-3 ist im Komponententest mit nachgebautem xterm gesehen
- E2E, ganze Testsuite, quality:change und Coverage, Budget des Einstiegs (npm run budget), probe:remove
- macOS und Windows, CI-Lauf dieses Commits
- Der neuere Stand a32b6cfaa auf pr-357/stand als Ganzes; ausgeführt wurde dort nur ShellTerminal.dialog-focus.test.ts
- Auf dem Merge mit main und mit dem Umbau liefen nur die Typprüfung der Oberfläche und bei main die zwei Regeltests der Listen, keine weiteren Tests
