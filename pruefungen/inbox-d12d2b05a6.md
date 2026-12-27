# Prüfbericht d12d2b05a6 (Inhalt d5d2df6fa1) gegen bbd39ddff0

**Produkt: frei. UX: frei, mit P2-Nacharbeit. Architektur: frei.** Kein P0 und kein P1. Von den P2-Befunden würde ich 1 bis 3 bald beheben, sie blockieren aber nicht.

d12d2b05a6 und d5d2df6fa1 haben dieselbe patch-id, die Übernahme ist also inhaltsgleich.

## Antworten

**1. Sicherheit: in Ordnung**
- Alle neuen Stellen nutzen `renderMessageMarkdown` und `MarkdownView` mit dem Profil `inbox`, also den Weg, den Inbox-Nachrichten schon gingen.
- Mit bösartigem Text in „Grund“ einer Rückfrage nachgestellt:
  - `<button>` und `<img onerror>` bleiben Text.
  - `javascript:`, `file:` und `data:` werden keine Links.
  - Bilder von außen bleiben ein Platzhalter ohne Abruf.
  - Aufgabenkästchen werden nicht zu Feldern.
  - Nur die Webadresse ging an `openExternal`, ihr wirkliches Ziel steht im Tooltip.
- Ein Agent kann keinen bedienbaren Knopf und keine Freigabe vortäuschen. Werkzeugknöpfe gibt es nur im Profil `file`, deshalb sendet auch nichts versehentlich das Formular im Rückfragedialog ab.
- Große Überschriften wie „Minimap: Freigabe erteilt“ sind möglich, stehen in der Karte aber eingerückt unter „Grund“ oder „Empfehlung“. Schwächer ist der Dialog, siehe P2-5.

**2. Produkt und UX**
- Vorhandene Bausteine und Tokens, keine neuen festen Texte. Lange Inhalte rollen in begrenzter Höhe, und die Breitenregeln (`min-width: 0`, Umbruch) sind im Code schlüssig.
- Die App-Oberfläche ist dunkel (`color-scheme: dark`). Hell gibt es in den Tokens nur für das Lesetheme, das die Inbox nicht nutzt.

**3. Architektur**
- Keine Regel gelockert, keine Erlaubnisliste gewachsen.
- oxfmt, oxlint und ESLint sind für die 8 Dateien sauber. `quality:change` gegen bc3f27ef00 meldet keinen sicheren neuen Befund.
- Die Tests halten, was sie versprechen: Gegen den alten Quelltext werden 4 davon rot, mit der Änderung sind alle grün (Inbox-Ordner und `markdown-safe-elements`).
- Der Haken in Ticket 05, Zeile 22 („Markdown sicher gerendert, ohne rohes HTML und ohne Anfragen nach außen“) ist ehrlich. Er war schon vorher gesetzt, die Änderung fasst das Ticket nicht an.

**4. Zusammenführen**
- `git merge-tree` läuft ohne Konflikt, das Ergebnis sind genau diese 8 Dateien. Auf dem zusammengeführten Stand sind 5 betroffene Testdateien grün (30 Tests).

## Befunde

Pfade unter `src/renderer/src/`, Inbox-Komponenten in `components/agent-inbox/`.

**P2-1: Abschnittstitel einer Übergabe verlieren Inhalt** (`InboxMessageBody.vue:15`, `agent-inbox/lists.ts` `messagePreview`)
- Die Textvorschau entfernt alles, was wie HTML aussieht, und paarige `__`, auch in Code. Nachgestellt:
  - `Map<string, User> in __init__.py` wird „Map in init.py“.
  - `` `<Foo>` `` wird zu zwei leeren Backticks.
- Vorher stand der Titel vollständig da. Jetzt zeigt ihn nur noch „Markdown anzeigen“.
- Dasselbe trifft das Zitat (`InboxComposer.vue:117`): „Bitte <nicht löschen!> freigeben“ erscheint als „Bitte freigeben“. Ein Zitat, das nur ein Bild ohne Alt-Text enthält, ist leer.
- Vorschlag: den Klartext aus den markdown-it-Tokens nehmen.

**P2-2: Übergabe im Auftragsdialog ist zugeklappt** (`InboxJobDialog.vue:117`)
- Übergaben werden ebenfalls Aufträge (`src/main/agent-inbox/jobs.ts:35`). Der Dialog zeigt sie als geschlossenes `<details>`, vorher war der Text direkt sichtbar.
- Man entscheidet also zunächst nur mit einer Vorschau von 90 Zeichen.

**P2-3: Verweise ohne Wirkung** (`InboxQuestionFacts.vue:34`, `InboxJobDialog.vue:117`, `InboxQuestionActionDialog.vue:62`)
- `[x](./src/x.ts)` sieht dort wie ein Link aus. Ein Klick tut nichts und meldet nichts, weil niemand `follow` behandelt. In der Nachricht darüber öffnet derselbe Verweis die Datei.

**P2-4: Startfokus auf einem Agentenlink** (`InboxJobDialog.vue:117`)
- Der Dialog setzt keinen eigenen Startfokus. An einem nachgebauten `<dialog>` in Chrome nachgestellt: Bei kurzem Text mit Weblink liegt der Fokus auf dem Link, Enter öffnet dann den Browser. Ohne Link im Text lag er auf „Ursprung“.

**P2-5: Kontext im Rückfragedialog kaum noch abgesetzt** (`InboxQuestionActionDialog.vue:62` und `:106`)
- Die gedämpfte Farbe ist weg, Überschriften sind neu möglich, und ein Absender steht nicht dabei. Der Agententext sieht dadurch eher nach Minimap aus. Absender nennen oder als Zitat absetzen.

**P2-6: Laufzeit bei künstlichen Übergaben** (`InboxMessageBody.vue:13`, `preview/markdown-message.ts`)
- Die Linkdefinitionen werden für jeden Abschnitt kopiert. 2600 Definitionen mal 5000 leere Abschnitte (innerhalb der Grenze von 64 KB) brauchten 2,6 s statt 21 ms. Im Alltag nicht spürbar.

**P2-7: Uneinheitlich** (`InboxQuestionOptions.vue`)
- Antwortoptionen zeigen Markdown weiter roh, Grund und Empfehlung nicht mehr.

**Vorbestehend, nicht von dieser Änderung:** Eine 64-KB-Nachricht mit einer sehr langen, oft benutzten Linkdefinition erzeugt rund 320 MB HTML. Das gehört in ein eigenes Ticket.

## Nicht geprüft

- Laufende App: keine Screenshots, schmale Breite nur aus dem CSS beurteilt, kein echter Vorleser
- E2E, vue-tsc, die volle Suite und die CI
- Kontraste nicht gemessen
- macOS und Windows

Der Worktree ist entfernt, `node_modules` im Hauptordner ist unversehrt. Nichts gepusht, nichts auf GitHub geschrieben.
