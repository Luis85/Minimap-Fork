# Freigabe: Regel und Listen des Rahmens (16 bis 20)

Geprüfter Commit: `f7e1724df` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteile:** Produkt frei · UX frei · Architektur frei. Das Gesamturteil steht in der [Übersicht](release-uebersicht.md).

## Produkt: frei

Das Paket misst die Grenze des App-Rahmens und friert sie ein; an der App ändert es nur Ablageorte, Importpfade und Kommentare, kein Verhalten und keine gespeicherten Daten. Alle neun Punkte sind belegt, die bekannten Befunde zu diesen Tickets sind am Commit behoben. Drei neue P2 halten nicht auf: Der Zeilenzähler liegt in einer Datei, die sich alle Umzüge teilen, ein Rezept widerspricht der neuen Regel, und der Merge von main bringt neue Importe mit.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Bringt das Paket den Plan voran | ja | Stufe 0 des Plans („Grenze messen und einfrieren“, A1, A13, A17) ist da: classes.json, .fallowrc.frame.jsonc, 369 Zeilen unter imports/ und 500 unter store-importers/, beide nachgezählt. Selbst ausgeführt: npm run quality:static meldet „Importe des App-Rahmens in Bereiche: 356, auf den Ausgangslisten: 356“ (vorher 365 in Ticket 17, 29 kamen mit Entscheidung 79 dazu). rahmen-liste (53), importeure-der-rahmen-stores (16), app-frame-report (8) und check-push (19) sind grün. Die Ziel-Tabelle im Plan trägt die Ausgangswerte. |
| 2. Für sich nutzbar, auch ohne spätere Stufen | ja | Die Sperre wirkt sofort in quality:static, quality:change, check:push und im Entwurf der CI (quality.mjs, check-push.mjs, draft-tests.mjs). Eigene Probe über judgeFrameImports: Ein neuer Import in MainPages.vue wird mit Datei, Zeile und Verweis auf docs/architecture.md gemeldet. Die umgezogenen Module laufen ohne spätere Stufe (63 Tests in 7 Dateien grün). Einschränkung: Das Rezept für eine Seite widerspricht der Regel, siehe Befund. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | git diff gegen die Merge-Basis (bd8fa8bdc) über src/main, src/shared, src/preload, packages und fixtures ist leer. Das Paket berührt keine Hooks, keine Konfiguration und keinen Aufruf eines Agenten-Werkzeugs. |
| 4. Vorsichtig mit laufender Arbeit | ja | Die src-Diffs der Merges 91c60de0d (19) und d1e1bb08a (20) sind vollständig gelesen: nur Importpfade, Umzüge und Kopfkommentare. Die übrigen Merges des Pakets ändern src nicht. Kein Weg in eine Session oder ein Terminal ist berührt. |
| 5. Ruhig | ja | Keine neue Anzeige, kein neuer Hinweis, der Katalog src/shared/i18n ist unverändert. Die Meldung über neue Importeure der Rahmen-Stores bleibt bis Ticket 25 eine Ausgabe im Testlauf und eine Anmerkung in der CI, für Nutzer unsichtbar. |
| 6. Status auch als Wort | entfällt | Kein Status wird neu gezeigt oder geändert. checkout-parts.ts (Statusleiste) und RasterNotice.vue sind nur umgezogen, ihre Texte und Tests sind gleich. |
| 7. Brechende Änderungen in docs/breaking-changes.md | entfällt | Es gibt keine. Verträge, plugins/define.ts, packages/extension-api, Befehls-IDs und Schlüssel der Einstellungen sind unverändert. breaking-changes.md gilt nur Namen, die außerhalb des Codes leben; die neue Entwicklerregel steht in docs/architecture.md und docs/howto/entwicklungsbefehle.md. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | ja | Alle Kriterien von 16 bis 20 sind noch ohne Haken. Ticket 20 nennt die zwei nicht umgezogenen Dateien mit Importeur; ihre Folge steht in Ticket 28 (Kriterium) und 66 (Kommentar). Ticket 17 nennt die Grenze „Zeile gegen Zeile tauschen“, Ticket 18 die nur gemeldeten Importe und die Obergrenze für Ticket 25. Nicht vermerkt sind die zwei Grenzen aus den Befunden (gemeinsamer Zeilenzähler, Rezept). Kein gesetzter Haken behauptet dazu etwas Falsches. |
| 9. Gespeicherte Daten bestehender Nutzer verträglich | ja | Gegen die Merge-Basis und damit gegen den Stand, auf dem origin/main aufsetzt: Die Schemas für Layout, Tabs und Einstellungen liegen in src/shared und sind unverändert, src/main (Profil) ebenso. localStorage nutzt in der Oberfläche nur phone/token-store.ts, auch unverändert. frame/layout.ts und layout-memory.ts sind nicht im Diff, layout-memory.node.test.ts ist grün (17). split-view.ts rechnet nur die Geometrie, sein Umzug ändert nichts Gespeichertes. |

### REL-55 · P2 · hält nicht auf: Der gemeinsame Zeilenzähler hebt auf, dass Umzüge verschiedener Bereiche nie dieselbe Datei ändern

- **Stelle:** tests/lint/rahmen-liste.test.ts:30 (LINES = 369); tests/lint/importeure-der-rahmen-stores.test.ts (LINES = 500); Kriterium 3 von Ticket 17, Kriterium 1 von Ticket 18
- **Grund:** Die Behebung von V1 und IMPORTEURE-3 verlangt die genaue Zahl der Zeilen. Jeder Umzug muss jetzt dieselbe Zahl ändern, obwohl die Kriterien eine Datei je Bereich verlangen, damit Umzüge „nie dieselbe Datei“ ändern. Nachgestellt: Zwei parallele Branches streichen je eine Zeile (costs.txt, browser.txt) und setzen LINES auf 368. git merge-tree führt sie ohne Konflikt zusammen, danach gibt es 367 Zeilen bei LINES = 368, der Test ist also rot. Er scheitert laut statt still, und die Meldung nennt die richtige Zahl; Nutzer merken nichts. Darum hält er nicht auf, trifft aber jede Welle paralleler Umzüge in Stufe 5. Kein Ticket nennt diese Grenze.
- **Vorschlag:** Die Zahl je Bereich neben dessen Liste führen oder gegen die Listen der Merge-Basis prüfen („keine neue Zeile gegenüber der Basis“). Mindestens die Grenze in Ticket 17 und 18 vermerken, bevor die Haken gesetzt werden.
- **Frage an den Nutzer:** Reicht es, dass jede Liste ihre eigene Datei hat, auch wenn alle Umzüge eine gemeinsame Zahl ändern? Empfehlung: für diesen Übertrag annehmen und vermerken, vor Stufe 5 auf eine Zahl je Bereich umstellen.

### REL-56 · P2 · hält nicht auf: Das Rezept „Ansicht im Hauptbereich“ führt in die neue Sperre

- **Stelle:** docs/howto/ansicht-im-hauptbereich.md, Schritt 2 (Zeile 12); Gegenstück docs/architecture.md, „Rahmen, gemeinsam, Bereich“
- **Grund:** Das Rezept sagt weiter, eine neue Seite trage ihre Komponente in MainPages.vue ein. Dieser Import ist jetzt verboten: Die eigene Probe über judgeFrameImports meldet „Neuer Import des App-Rahmens in einen Bereich (1)“, und die Listen dürfen nicht wachsen. Kein Rezept nennt die Regel. Für eine Seite, die zu keiner Kern-Erweiterung gehört, gibt es bis zum Register der Stufe 1 also keinen beschriebenen Weg. Nachgeführt wird das Rezept erst mit Ticket 63 in Stufe 7. Der Weg über eine Kern-Erweiterung ist im Rezept verlinkt, darum hält der Befund nicht auf.
- **Vorschlag:** Einen Satz an den Anfang des Rezepts: Ein neuer Import im Rahmen ist seit oberflaechen-architektur/17 gesperrt, neue Seiten kommen als Kern-Erweiterung. Dazu, wer eine Ausnahme bis Stufe 1 erlaubt.
- **Frage an den Nutzer:** Darf bis zum Ende von Stufe 1 eine Seite ohne Kern-Erweiterung mit einer begründeten neuen Zeile auf der Liste entstehen? Empfehlung: nein, neue Seiten nur als Kern-Erweiterung; eine Ausnahme entscheidet der Nutzer.

### REL-57 · P2 · hält nicht auf: Der Merge von main ist textlich konfliktfrei, bringt aber neue Importe des Rahmens in Bereiche; main ist inzwischen weiter

- **Stelle:** src/renderer/src/components/frame/SidebarWorkflowList.vue auf main (neuer Import shared/workflows/halt); origin/main steht auf 50b7e5796 (#351)
- **Grund:** Der Auftrag nennt die zwei neuen Importe und ein eigenes Paket dafür. Neu ist: origin/main enthält jetzt auch #351, der Auftrag geht von ddaeddabf aus. git merge-tree meldet auch gegen 50b7e5796 keinen Konflikt, die Regeltests können dort aber weitere Unterschiede zeigen. Der geprüfte Commit selbst ist in sich stimmig.
- **Vorschlag:** Das Merge-Paket gegen das aktuelle origin/main bauen und dort rahmen-liste, importeure-der-rahmen-stores und quality:static laufen lassen; neue Importe lösen, statt die Zahl der Zeilen zu erhöhen, oder den Nutzer die Ausnahme entscheiden lassen.

**Nicht geprüft:**

- Verhalten in der laufenden App, E2E, macOS und Windows. Für dieses Paket ist nur am Diff belegt, dass sich nichts Sichtbares ändert.
- npm run probe:remove für extension-development; geprüft sind nur plugin-removal-list (7 Tests) und die Tests des umgezogenen Abschnitts.
- npm run quality:change mit einem echten Probe-Import in einem Wegwerf-Commit, weil keine Datei im Repository geändert werden durfte; geprüft über judgeFrameImports und den Lauf von quality:static.
- Die Regeltests auf dem zusammengeführten Stand mit origin/main (50b7e5796); geprüft ist nur, dass der Merge textlich konfliktfrei ist.
- Tickets 03, 04, 07, 73, 74 und 75 sowie die Befunde V4 und NACHARBEIT-1 bis 3, N1 und N2: Sie gehören zu anderen Paketen und sind hier nicht nachgeprüft.
- Die fachliche Richtigkeit jeder einzelnen Zuordnung in classes.json und in den 53 Listen.

## UX: frei

Das Paket ändert in der App nichts Sichtbares: Von seinen 13 Merges fassen nur 91c60de0d und d1e1bb08a Quellen unter src an, und dort ändern sich nur Dateiorte, Importpfade und Kommentare. quality:static und beide Regeltests sind am Commit grün; in nachgestellten Fehlerfällen nennen sie Datei, Zeile und Regel auf Deutsch, mit Exit 1. Offen sind nur Schwächen der Meldungen für Entwickler (P2) und die schon bekannten Fokus-Befunde aus Ticket 74, das nicht zu diesem Paket gehört; nichts davon hält auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | entfällt | Diff der 13 Merges zu 16 bis 20: Unter src ändern nur 91c60de0d und d1e1bb08a etwas. Maschinell gefiltert (ux-src-diff.txt): Unter src bleiben nur import-Zeilen und Kommentare übrig, dazu 7 Umzüge mit 93 bis 100 % Gleichheit. 226 Tests der umgezogenen Teile sind grün (ux-umzugstests.txt). |
| 2. Zustände leer, lädt, Fehler, gesperrt | entfällt | RasterNotice.vue trägt die Zustände leer, lädt und Fehler. Beim Umzug von components/frame nach components/sessions (d1e1bb08a) änderten sich nur ein Kommentar und ein Importpfad; Template und Style sind gleich. ExtensionDevelopmentSection.vue ist zu 100 % gleich. |
| 3. Tastatur und Fokus | entfällt | frame/alt-alone.ts (Alt öffnet das App-Menü) ist zu 100 % gleich, in TitleBarShell.vue ändert sich nur der Importpfad; der Test alt-alone.node.test.ts ist grün. Die offenen Fokus-Befunde NACHARBEIT-2 und NACHARBEIT-3 stammen aus Ticket 74, nicht aus diesem Paket. |
| 4. Schmale Breite | entfällt | Kein Style-Block und keine .css-Datei im Diff des Pakets geändert. In frame/split-view.ts (Geometrie der Felder) änderte sich nur der Importpfad zu layout; die Tests SplitDivider, EdgeDropZones und split-view.panes sind grün. |
| 5. Hell und dunkel | entfällt | Keine CSS-Zeile, kein Token und keine Klasse im Diff des Pakets. git diff --name-only je Merge auf *.css ist leer. |
| 6. Texte Deutsch und Englisch, nur aus dem Katalog | entfällt | git diff --name-only je Merge auf src/shared/i18n ist leer, und keine Template-Zeile ist geändert. Die neuen deutschen Meldungen gehören zu Entwicklerbefehlen unter scripts/ und tests/, nicht zur App. |
| 7. Status auch als Wort | entfällt | Keine Statusanzeige der App geändert; git-bar/checkout-parts.ts ist bis auf Kommentar gleich, der Test ist grün. Die Befehle nennen das Ergebnis in Worten („Neuer Import …“, „Diesen Import gibt es nicht mehr …“, „nur gemeldet“). |
| 8. Befehle: Fehlertexte, Exitcodes, Verständlichkeit | ja | In einer Wegwerfkopie des Commits ausgeführt. quality:static grün: Exit 0, „Importe des App-Rahmens in Bereiche: 356, auf den Ausgangslisten: 356.“ Die Fehlerfälle liefen über den Grenzschritt allein und die Regeltests. Neuer Import: Exit 1 mit Importpaar und Verweis auf den vorhandenen Absatz in docs/architecture.md. Verwaiste Zeile oder umbenannte Datei: Exit 1 mit Listendatei, Zeile und nächstem Schritt. Neue Zeile oder gestrichene Zeile: rot mit Handlungssatz. Neuer Importeur: Exit 0 mit Meldung und unter GITHUB_ACTIONS mit ::warning. Die Schwächen stehen als P2 in den Befunden. Ausgaben: ux-fehlerfaelle-rahmen.txt, ux-fehlerfaelle-importeure.txt. |
| Bekannte Befunde zum Paket (V1 bis V3, V5, V6, B1, B2, IMPORTEURE-1 bis 6) | ja | Am Commit behoben. V1: LINES = 369, eine gestrichene Zeile macht den Test rot. V2: dritter fallow-Lauf in architecture.md genannt. V3: Vermerk in Ticket 16. V5: Entscheidung 79 umgesetzt (ae74ef905). V6: use-follow-language nicht mehr in classes.json. B1: beide Tests in RULE_TESTS. B2: app-frame-report.mjs, Test grün. IMPORTEURE-1 und 3 bis 5 nachgestellt; IMPORTEURE-2 und 6 am Plan beziehungsweise am Test gelesen. |

### REL-58 · P2 · hält nicht auf: Ein einziger neuer Import des Rahmens macht 11 Tests rot, neun davon mit irreführender Ursache

- **Stelle:** tests/lint/rahmen-liste.test.ts:114-129 und 163-169
- **Grund:** Nachgestellt: App.vue importiert zusätzlich CostsPage.vue. Rot werden 11 von 53 Tests. Neben den zwei zuständigen scheitern acht Fälle „einen neuen Import aus dem Rahmen in einen Store ohne Klasse: …“ und „meldet an den echten Listen …“, die von stores/inbox.ts oder anderen Dateien sprechen. Dieselbe Ursache wie IMPORTEURE-1: Die Proben hängen am Stand des Repos. Der zweite rote Test nennt die richtige Ursache mit klarem Text, quality:static meldet nur diese eine Stelle, und der Lauf soll hier rot sein. Darum hinnehmbar.
- **Vorschlag:** In den Proben nur den eingefügten Import prüfen (Fund ohne Einfügung abziehen) und im Vergleich an den echten Listen die Zeilen der Listen als Fund nehmen, wie in importeure-der-rahmen-stores.test.ts.

### REL-59 · P2 · hält nicht auf: Meldung zu einem neuen Import nennt keinen nächsten Schritt; eine neue, nicht eingeordnete Datei des Rahmens heißt „Bereich“

- **Stelle:** scripts/lib/app-frame.mjs, judgeFrameImports (heading)
- **Grund:** Nachgestellt: Ein neues composables/use-neu.ts, das App.vue nutzt, ergibt „Neuer Import des App-Rahmens in einen Bereich (1)“. Gehört die Datei zum Rahmen oder ist sie gemeinsam, wäre der richtige Schritt ein Eintrag in classes.json. Das steht nur im verwiesenen, sehr langen Absatz von docs/architecture.md, nicht in der Meldung. Der Verweis führt zum Ziel, darum hinnehmbar.
- **Vorschlag:** Der Meldung einen Satz anhängen: „Den Import lösen; gehört die Datei zum Rahmen oder ist sie gemeinsam, in scripts/quality/app-frame/classes.json eintragen.“

### REL-60 · P2 · hält nicht auf: Rat „LINES senken“ gilt auch, wenn der Import noch da ist; ein Importeur fällt so still aus der Liste

- **Stelle:** tests/lint/importeure-der-rahmen-stores.test.ts:32-38
- **Grund:** Nachgestellt: Zeile 1 aus store-importers/costs.txt gestrichen, der Import besteht weiter. Rot ist nur „Zeilen gestrichen: LINES in dieser Datei auf 499 senken“. Folgt man dem Rat, ist alles grün bei 500 Importen und 499 Zeilen (ux-rat-befolgt.txt). Verwandt mit IMPORTEURE-5, aber ein anderer Weg. Der Import bleibt als „nur gemeldet“ sichtbar, und Ticket 25 stellt die Sperre scharf; darum hinnehmbar. Die Liste des Rahmens (rahmen-liste) ist nicht betroffen, dort ist der fehlende Eintrag selbst rot.
- **Vorschlag:** Im Rat ergänzen: „Steht der Import oben als ‚nur gemeldet‘, gibt es ihn noch: die Zeile zurücksetzen.“

### REL-61 · P2 · hält nicht auf: Kaputte classes.json oder .fallowrc.frame.jsonc endet mit Stapelspur und Exit 1 statt Meldung und Exit 2

- **Stelle:** scripts/lib/app-frame.mjs:51 und :72 (JSON.parse), aufgerufen in scripts/quality/quality.mjs frameBoundary()
- **Grund:** Nachgestellt mit je einer unvollständigen Datei: „<anonymous_script>:2 … SyntaxError: Expected property name or '}' in JSON at position 2“, Exit 1. Die Ausgabe nennt die Datei nicht, und Exit 1 heißt laut Kopf von quality.mjs „Befunde“, 2 „Fehler“. B2 hat nur den Bericht von fallow abgesichert. classes.json pflegt man von Hand, ein fehlendes Komma ist also möglich. Der Lauf bleibt rot, darum hinnehmbar.
- **Vorschlag:** Das Lesen beider Dateien absichern: „scripts/quality/app-frame/classes.json ist kein gültiges JSON: <Grund>“ und Exit 2.

### NACHARBEIT-3 · P2 · hält nicht auf: Shell-Feld: Nach „Terminal schließen“ und Abbrechen bleibt der Fokus auf ⋯ statt im Terminal

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts, activate() (paneHolds über .shell-pane)
- **Grund:** Am Commit offen: Die Behebung 931bd6965 ist kein Vorfahr von f7e1724df, und paneHolds prüft weiter das ganze Feld. Am Code bestätigt, nicht selbst nachgestellt. Der Rückschritt kommt aus Ticket 74, nicht aus 16 bis 20, und gehört zur Prüfung jenes Pakets. Keine Daten gehen verloren, keine Taste geht in ein falsches Terminal.
- **Vorschlag:** 931bd6965 in den Übertrag aufnehmen oder im Paket zu Ticket 74 entscheiden.

### NACHARBEIT-2 · P2 · hält nicht auf: Terminal greift über Klassennamen auf den Knopf ⋯ des Rahmens zu

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts:82
- **Grund:** Die Behebung (Mindestvorschlag) steckt in 931bd6965 und ist am Commit nicht enthalten. Kein falsches Verhalten bekannt; stammt aus Ticket 74, nicht aus diesem Paket.
- **Vorschlag:** Mit NACHARBEIT-3 zusammen übernehmen.

**Nicht geprüft:**

- Laufende App mit npm run live, Bilder in hell, dunkel und schmal: nicht gestartet, weil der Diff kein Template, keinen Text und kein CSS ändert
- E2E, vue-tsc, Build und npm run quality:change im Ganzen; der Grenzschritt darin ist derselbe wie in quality:static
- Ob GitHub die ::warning-Zeile wirklich als Anmerkung zeigt; nur die Ausgabe mit GITHUB_ACTIONS=1 gesehen
- Merge mit main (ddaeddabf) samt der zwei neuen Importe: nicht nachgestellt, laut Auftrag eigenes Paket. Betroffen wäre die Meldung „Neuer Import des App-Rahmens in einen Bereich“
- V4 (Import von stores/drag in use-native-references.ts, Ticket 07): gehört zu einem anderen Paket; b620a65c8 ist kein Vorfahr des Commits, nicht weiter geprüft
- Verhalten auf macOS und Windows

## Architektur: frei

Die Grenze des App-Rahmens ist gemessen, eingefroren und wird durchgesetzt: 356 Importe in Bereiche statt 394 auf origin/main, alle berührten Regeltests grün, quality:static Exit 0, und die Gegenproben mit verbotenen Importen sind rot. Kein P0 oder P1 in diesem Gebiet; offen bleiben acht P2, davon fünf neue, keiner hält auf. Das bekannte Paket „main nachziehen“ ist größer als angenommen: fünf statt zwei neue Importe des Rahmens, eine verwaiste Zeile und ein Typfehler, obwohl der Merge ohne Konflikt läuft.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Zielbild „reine Hülle“ näher als auf origin/main, mit Zahlen | ja | Gezählt in Kopien mit den Klassen und der Rechnung des Commits (tests/lint/rahmen-liste.ts). origin/main ddaeddabf: 394 Importe des Rahmens in Bereiche aus 137 Dateien, 16 Fachdateien im Ordner des Rahmens. Merge-Stand bd8fa8bdc: 389, 137, 16. Commit: 356, 119, 13. Der Rückgang liegt fast ganz bei den reinen Modulen (73 auf 47), dazu Stores 143 auf 138 und Fachmodule 105 auf 104. Komponenten bleiben bei 56 (57 mit RasterNotice am alten Ort). Die drei festen Listen und die Beiträge nach Maß sind unverändert, wie für Stufe 0 geplant. Gegenrichtung (A17): 500 Importe von Rahmen-Stores aus 299 Dateien, auf main 506 aus 303, am Merge-Stand 492 aus 296. Die acht zusätzlichen kommen aus der Teilung von terminals (Ticket 03: session-panes, attach-turns, use-reading-follow, session-menu) und aus V4. |
| 2a. A1: Der Rahmen importiert nichts aus einem Fachbereich, eine fallow-Regel prüft es, ein Verstoß lässt npm run check scheitern | ja | M1 verlangt laut Zeile R-A1 nur die Ratsche, null erst mit Ticket 63. Die Zone steht in .fallowrc.frame.jsonc, dritter Lauf in scripts/quality/quality.mjs (frameBoundary), auch in staticBlocks() und damit in npm run quality und check. Ausgeführt: quality:static Exit 0, „356, auf den Ausgangslisten: 356“. Einschränkungen: siehe die Befunde zum Umweg über util und zum Ort der Zone. |
| 2b. A13: gepflegte Liste mit drei Klassen | ja | scripts/quality/app-frame/classes.json: Rahmen 36 Stores, 75 Composables, 10 Dialoge; gemeinsam 13 Dateien. Maschinell gegen die Entscheidungen 57, 78 und 79 abgeglichen: keine genannte Datei fehlt, keine dem Bereich zugesprochene ist gelistet. rahmen-liste.test.ts ist grün. Seine Proben melden eine fehlende Datei, eine gemeinsame Datei mit Import in einen Bereich und einen Import des Rahmens ohne Klasse. |
| 2c. A17: Liste der Importeure der Rahmen-Stores, die nur schrumpft; scharf am Ende von Stufe 1 | ja | scripts/quality/app-frame/store-importers/ hat 500 Zeilen, der Test fand 500 Importe. importeure-der-rahmen-stores.test.ts: 16 Tests grün; verwaiste Zeile und zusätzliche Zeile sind rot, ein neuer Import wird gemeldet (Entscheidung 53, scharf mit Ticket 25). |
| 2d. A21: siehe Punkt 6 | ja | Zählung gegen bd8fa8bdc, Punkt 6. |
| 2e. Entscheidungen 76 bis 79 | ja | 76: Der Rahmen folgt dem Umbau, keine Übernahme in Gegenrichtung. 77: Ticket 02 in der Fassung von main, 76 nicht gebaut. 78 und 79: Klassen abgeglichen (2b); search, setup, start und extensions stehen in der Zone frame. |
| 3.1 Fenstervertrag: neuer fachlicher Eintrag ohne Operation | ja | git diff bd8fa8bdc HEAD zeigt unter src/shared keine Änderung; alle geänderten Quelldateien liegen unter src/renderer. |
| 3.2 Gesicht ruft Handler am Tor vorbei | ja | src/main und packages sind unverändert, kein Gesicht ist berührt. |
| 3.3 Schreibende Operation unter control, Zugriff ohne „nur der Mensch“ | ja | Der Katalog in src/shared/agent-api ist unverändert. |
| 3.4 Zweiter Schreiber in eine Session | ja | src/main/terminal und src/main/sessions sind unverändert. ein-weg-in-die-terminals.test.ts grün. Im Renderer kommt kein .write( und kein neuer Aufruf der API dazu. openSession und switchSession in session-panes.ts verzweigen wie vorher in terminals.ts (am Code verglichen). |
| 3.5 Lauf am Harness vorbei, Eingriff in Terminal-Sessions | ja | Kein Hauptprozess, kein Hook und keine Konfiguration der Agenten-Werkzeuge im Diff. |
| 3.6 Neues core-Sonderrecht | ja | tests/lint/core-glieder-erlaubt.ts unverändert, core-glieder.test.ts grün. |
| 3.7 Einstellung an der Schicht vorbei | ja | src/shared/settings.ts und die Einstellungen im Hauptprozess sind unverändert; kein neuer Schlüssel, kein localStorage im Diff. |
| 3.8 electron außerhalb des Adapters, no-window | ja | Kein Import von electron im Diff, src/main unverändert. |
| 3.9 Neuer Import des Rahmens in einen Bereich, Bereich nimmt einen Rahmen-Store | ja | Gegen den Merge-Stand kommen drei Zeilen mit neuem Ziel dazu: use-recent-opens, use-sidebar-actions und stores/drag nach session-panes statt terminals (Teilung aus Ticket 03). Es ist dieselbe Abhängigkeit am neuen Ort. In der Gegenrichtung gibt es am Commit den bekannten P2 V4 (use-native-references nach stores/drag); die schmale API kommt erst mit Ticket 25. |
| 3.10 Neuer Wert in einer festen Liste oder Beitrag nach Maß | ja | frame/pages.ts, frame/layout.ts, frame/plugin-slots.ts, plugins/define.ts und src/shared/core-ribbon-areas.ts sind unverändert. |
| 3.11 Still geändertes Verhalten oder Gespeichertes | ja | Keine Schemadatei und keine fixtures im Diff. Keine expect-Zeile geändert außer den zwei Erwartungen in check-push.test.ts (Punkt 6). Das Verfallen der Zugmarken beim Wechsel der Umgebung (stores/drag.ts) ist gewollt und hat einen eigenen neuen Test. |
| 4. Schichten | ja | quality:static Exit 0 (toter Code, Zyklen, Grenzen aller drei Konfigurationen, Duplikate). richtungen (38), zone-der-erweiterungen (46) und ordner-des-hauptprozesses (35) grün. ESLint, oxlint und oxfmt auf die geänderten Dateien ohne Befund. Verschobene Module importieren nur Rahmen und Neutrales; session-panes kennt terminals, nicht umgekehrt. |
| 5. Ausnahmelisten geschrumpft, kein Regeltest abgeschwächt, Gegenprobe | ja | Ausgangsliste 381, dann 352, dann 370 durch den einmaligen Bestand aus Entscheidung 79, heute 369 Zeilen, festgehalten als LINES = 369. .fallowrc.jsonc, .fallowrc.main.jsonc und eslint.config.js unverändert; tests/lint/proben.ts bekam nur einen zusätzlichen Parameter; kein skip oder only. Gegenprobe in einer Kopie: Komponente und Store in SidebarHeading.vue lassen quality:static mit Exit 1 enden, beide Zeilen genannt. Reexport und import() mit eingeschleust: rahmen-liste.test.ts rot. Import samt neuer Zeile: rot am LINES-Test. Grenze, in Ticket 17 vermerkt: Eine gegen eine andere getauschte Zeile fällt nur im Diff auf. |
| 6. A21: keine entfernte oder geänderte expect-Zeile gegen den Merge-Stand von main | ja | git diff -M bd8fa8bdc HEAD -- tests: keine Zeile mit expect( entfernt oder geändert, tests/e2e unverändert. Zusätzlich 1709 ganze expect-Ausdrücke vor und nach dem Diff verglichen. Zwei Abweichungen, beide in tests/unit/scripts/check-push.test.ts: Der erwartete Name des Schritts „Regeltests (…)“ endet jetzt mit „App-Rahmen“, die Zeile mit expect( selbst ist gleich. Es ist der Name eines Prüfschritts, kein Verhalten der App, also außerhalb von A6. Sechs umgezogene Testdateien behalten alle Prüfungen. Die übrigen Änderungen sind Importe, Store-Namen und die Herkunft der Zugmarken. |
| 7. Keine Doppelwege | ja | explorer/file-drag.ts ist gelöscht und durch frame/drag-data.ts ersetzt; fuzzy, split-view, alt-alone und checkout-parts gibt es einmal, kein Import der alten Pfade in src oder tests. Die umgezogenen Wege sind aus terminals.ts und main-view.ts entfernt, ohne Weiterleitung. Zonen und Listen haben eine Quelle (scripts/lib/app-frame.mjs) für fallow und Test. Keine blockierenden Duplikate. |
| 8. Zusammenspiel mit dem Umbau | ja | git merge-tree HEAD gegen fork/pr-369/stand (f8775a86c): Konflikte nur in docs/architecture.md und docs/howto/entwicklungsbefehle.md (je ein Absatz), beide „geteilte Doku“, die der Abgleich im Rahmen-Branch löst. Im Merge-Baum 356 Importe und 500 Importeure, kein neuer; fünf Regeltests (168 Tests) grün; vue-tsc für tsconfig.web.json ohne Fehler. Regel 1 ist damit eingehalten. ADR-Nummern: Der Rahmen vergibt keine. |
| 9. docs/architecture.md, Glossar und ADRs sagen, was gebaut ist | ja | docs/architecture.md Zeile 410 (Klassen, Zonen, Listen, Gegenrichtung), Zeile 464 (session-panes), Zeile 492 (Regel und Werkzeug), Zeile 522 (drei Läufe) stimmen mit dem Code überein. Das Glossar nennt Ansicht und Region als geplant und noch nicht gebaut. Der ADR zur Hülle ist Ticket 14 und parkt beim Nutzer. Zwei Lücken stehen als P2 unter Befunde. |

### REL-62 · P2 · hält nicht auf: Ein Import über einen neutralen Ordner umgeht die Grenze des Rahmens

- **Stelle:** .fallowrc.frame.jsonc (Zone neutral, rules); tests/lint/rahmen-liste.ts commonIntoArea
- **Grund:** Nachgestellt: src/renderer/src/util/umweg.ts mit „export * from '../sessions/status'“, importiert in components/frame/SidebarHeading.vue. rahmen-liste.test.ts bleibt grün, quality:static endet mit Exit 0 und „356, auf den Ausgangslisten: 356“. Nur die Einträge unter common werden auf Importe in Bereiche geprüft, nicht util/, menus/, errors/ und app/. Ein Store auf demselben Weg fällt über die Schichten auf, ein reines Fachmodul nicht. Heute nutzt das niemand: Aus der Zone neutral importieren nur main.ts und plugins/index.ts Bereiche. Darum kein Halt.
- **Vorschlag:** Dieselbe Prüfung wie für common auf alle neutralen Dateien unter src/renderer/src ausdehnen, mit main.ts und plugins/index.ts als benannten Ausnahmen, dazu eine Probe im Test. Der Bestand ist heute leer.

### REL-63 · P2 · hält nicht auf: Der Merge mit main bringt fünf statt zwei neue Importe des Rahmens und bricht die Typprüfung

- **Stelle:** Merge-Baum f97184409 (HEAD mit origin/main ddaeddabf); src/renderer/src/composables/use-steered-views.ts:9
- **Grund:** Der Commit für sich ist nicht betroffen, das Paket „main nachziehen“ schon. Neue Importe: OperationStack.vue nach AccessSuggestion.vue und nach stores/agent-steering, SidebarWorkflowList.vue nach shared/workflows/halt, use-environment-followers nach stores/agent-steering, frame/plugin-slots nach shared/workflows/autopilot-template. Dazu 15 neue Importeure von Rahmen-Stores und eine verwaiste Zeile in store-importers/workflow.txt (use-autopilot-switch nach stores/notices). Ergebnis: 12 Tests in zwei Regeltests rot. vue-tsc meldet außerdem TS2305: use-steered-views.ts holt terminalOf aus frame/main-view, die Funktion liegt seit Ticket 04 in frame/content-queries. Git meldet beides nicht.
- **Vorschlag:** Den Umfang des Pakets berichtigen: Importpfad in use-steered-views.ts ändern, die fünf Importe einordnen, Listen und LINES nachführen, danach typecheck fahren. Listen dürfen laut Bauauftrag durch main wachsen, das gehört mit Grund in den Baubericht.

### REL-64 · P2 · hält nicht auf: Ticket 17, Kriterium 1 nennt .fallowrc.jsonc, die Zone steht in einer eigenen Datei

- **Stelle:** .scratch/oberflaechen-architektur/issues/17-zone-des-rahmens-mit-erlaubnisliste.md, Kriterium 1; .fallowrc.jsonc:222; .fallowrc.frame.jsonc
- **Grund:** Im Wortlaut verlangt das Kriterium, dass die Zone des Rahmens in .fallowrc.jsonc alle Ordner deckt. Dort deckt renderer-frame weiter nur components/frame/**/*.vue. Gebaut ist eine eigene Konfiguration mit drittem Lauf. A1 verlangt nur eine fallow-Regel und ist erfüllt; der Grund (jede Datei hat dort genau eine Zone, die ihrer Schicht) steht im Ticket und in docs/architecture.md. Es fehlt nur die Zustimmung zur Abweichung; der Haken ist noch nicht gesetzt. Die Wirkung ist da, darum kein Halt.
- **Vorschlag:** Kriterium 1 mit Zustimmung des Nutzers auf .fallowrc.frame.jsonc ändern, bevor der Haken gesetzt wird.
- **Frage an den Nutzer:** Darf die Grenze des Rahmens in einer eigenen Prüfdatei stehen statt in der gemeinsamen, die das Ticket nennt? Empfehlung: ja, die Prüfung ist dieselbe und nimmt den Dateien keine andere Regel weg.

### REL-65 · P2 · hält nicht auf: Der Abschnitt „Zielarchitektur“ nennt den Rahmen als Hülle nicht, eine Zeile ist überholt

- **Stelle:** docs/architecture.md:186 („Weg dorthin“)
- **Grund:** Der Bauauftrag verlangt, dass dieser Abschnitt nach jedem Meilenstein sagt, was gebaut ist. Der Plan „App-Rahmen als reine Hülle“ hat dort keine Zeile, obwohl Stufe 0 steht. „Je Aufgabe ein Store“ nennt weiter nur die Teilung von view und als Weg Ticket 03, das in diesem Stand gebaut ist; stores/terminals.ts gibt nach der Teilung noch 34 Glieder zurück, die Zeile spricht von höchstens 29 je Store (das stimmt nur für die vier Teile von view). Der gebaute Stand selbst ist in Zeile 410 vollständig beschrieben, darum kein Halt.
- **Vorschlag:** Eine Zeile „Rahmen als reine Hülle“ mit 356 Importen und den nächsten Tickets ergänzen und die Zeile zu den Stores nachführen, am besten zusammen mit dem Abgleich, der diese Datei ohnehin anfasst.

### REL-66 · P2 · hält nicht auf: Das Glossar nennt bei „Region“ den Stapel des Fensters nicht

- **Stelle:** GLOSSARY.md, Eintrag „Region“
- **Grund:** A2 und Entscheidung 66 nennen acht Regionen, darunter den Stapel des Fensters für die Freigabe-Anfragen. Das Glossar zählt sechs auf, dazu die Titelzeile, und nennt die Menge geschlossen. Der Eintrag steht als geplant da und der Beleg zu A2 ist erst an M5 fällig, darum kein Halt.
- **Vorschlag:** „Stapel des Fensters (nur Kern-Erweiterungen, nur die Freigabe-Anfragen)“ ergänzen.

### V4 (rahmen-1) · P2 · hält nicht auf: Der Composer der nativen Sessions importiert den Rahmen-Store drag

- **Stelle:** src/renderer/src/composables/use-native-references.ts:19
- **Grund:** Am Commit noch offen: Der Import steht dort und auf der Liste der Importeure. Behoben ist er erst mit b620a65c8 auf pr-357/stand, der nicht in diesem Commit liegt. Die Sperre wird laut Entscheidung 53 erst mit Ticket 25 scharf.
- **Vorschlag:** b620a65c8 mit dem nächsten Übertrag mitnehmen.

### NACHARBEIT-2 (rahmen-3-nacharbeit) · P2 · hält nicht auf: Das Terminal steuert einen Knopf des Rahmens über seinen Klassennamen

- **Stelle:** src/renderer/src/composables/use-session-terminal-focus.ts
- **Grund:** Am Commit offen: menuToRelease fehlt in terminal/terminal-focus.ts, die Behebung liegt in 931bd6965 auf pr-357/stand. Der Zugriff geht über das DOM, darum sehen ihn weder Liste noch fallow. Der Ansichts-Vertrag kommt erst in Stufe 1.
- **Vorschlag:** 931bd6965 mitnehmen und die Stelle beim Ansichts-Vertrag (Ticket 22) auflösen.

### NACHARBEIT-3 (rahmen-3-nacharbeit) · P2 · hält nicht auf: In der Shell bleibt der Fokus nach „Terminal schließen“ und Abbrechen auf dem Menüknopf

- **Stelle:** src/renderer/src/composables/use-shell-terminal.ts:116
- **Grund:** Am Commit offen, weil 931bd6965 nicht enthalten ist. Nicht selbst nachgestellt, übernommen aus dem Review. Kein Verstoß gegen eine Schicht oder Liste.
- **Vorschlag:** 931bd6965 mitnehmen.

**Nicht geprüft:**

- CI-Lauf dieses Commits (prüft die Release-Sitzung)
- Volle Testsuite, E2E, probe:remove und npm run check; gelaufen sind einzeln zehn Regeltests, sieben Testdateien und quality:static
- Einstiegsbudget (npm run budget) und Verhalten in der laufenden App
- quality:change und check:push als Ganzes; nur ihre Teile für den Rahmen am Code und über quality:static
- Typprüfung der Bäume außerhalb von tsconfig.web.json in den beiden Merge-Bäumen
- Windows und macOS
- Bekannte Befunde V1, V2, V3, V5, V6, B1, B2 und IMPORTEURE-1 bis 6: am Commit am Code oder über die Tests als behoben gesehen, ihre Proben nicht alle wiederholt; NACHARBEIT-N1 und N2 betreffen Code, der erst nach diesem Commit entstand
