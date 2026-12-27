---
stage: verify
---

# 83: Fragerunde, Formular und eigene Seite verlieren Antworten zu Kennungen wie „prototype“

**What to build:** Heißt in einer Frage des Agenten ein Schritt, ein Feld oder die Frage selbst `prototype` (auf einer eigenen Seite auch `constructor`), verschwindet die Antwort des Nutzers. Auf einer eigenen Seite zeigt Minimap sie als gesendet, der Agent bekommt aber eine leere Antwort.

**Type:** bug

**Status:** needs-triage

## Was passiert

Der Agent stellt Fragen als Fragerunde (Grilling), als Formular aus mehreren Feldern (Compose) oder als eigene Seite. Jeder Schritt und jedes Feld hat dabei eine Kennung, die der Agent vergibt und der Nutzer nicht sieht. `prototype` liegt als Name nahe, etwa für den Schritt „Brauchen wir einen Prototyp?“.

Mit so einer Kennung geht verloren, was der Nutzer eingibt:

- **Eigene Seite mit einer Auswahl:** Der Nutzer wählt und sendet, Minimap zeigt „beantwortet“. Gespeichert und beim Agenten steht eine leere Antwort. Wartet ein Workflow auf diese Entscheidung, gilt die Zusage als Ablehnung (`other_choice`).
- **Fragerunde:** Die Antwort auf den Schritt erscheint nicht und fehlt nach einem Neustart samt Kommentar. Eine Pflichtfrage bleibt offen, die Runde lässt sich nie senden. Ist die Frage freiwillig, endet Senden mit `conflict`; nach einem Neustart geht die Runde ohne die Antwort hinaus, ohne Hinweis.
- **Formular:** Der eingegebene Wert erscheint nicht. Ein Pflichtfeld gilt als leer, das Formular lässt sich nie senden. Ist das Feld freiwillig, endet Senden mit `conflict`; nach einem Neustart geht das Formular ohne den Wert hinaus, ohne Hinweis.
- **Felder einer eigenen Seite:** Was die Seite sich merken lässt, fehlt nach dem Neuladen. Schlägt die Seite eine Folgeaktion mit Daten vor, fehlt das Feld schon in dem Vorschlag, den der Nutzer bestätigt.

Ursache: `v.record` und `v.objectWithRest` von Valibot überspringen die Schlüssel `__proto__`, `prototype` und `constructor` still. Es ist derselbe Fehler wie im Quiz (Ticket 82). Fragerunde und Formular weisen `constructor` beim Anlegen ab, `prototype` nicht: Ihre Prüfung lehnt nur Namen ab, die jedes Objekt erbt, und `prototype` gehört nicht dazu. Die Kennung der Frage einer eigenen Seite prüft niemand darauf.

### Was davon noch in der Datei steht

Beim Formular steht der Wert zu `prototype` nach dem Schließen noch in `interactions.json` (`view.branches.active.values.answers.values`) und fällt erst beim Lesen weg. Ändert der Nutzer danach ein anderes Feld, überschreibt Minimap ihn endgültig. Bei der Fragerunde und der Frage einer eigenen Seite fehlt die Antwort schon in der Datei, dort ist nichts zu retten.

### Welche Stellen betroffen sind

„Nachgestellt“ heißt: auf `main` (`b26e44f0d`) vom Anlegen über den Vertrag zwischen Fenster und Hauptprozess bis in die Datei `interactions.json` und nach einem Neustart wieder gelesen, mit einer gewöhnlichen Kennung als Gegenprobe. Pfade ohne Ordner liegen unter `src/shared/interactions/`.

| Stelle | `prototype` | `constructor` | Beleg |
| --- | --- | --- | --- |
| Fragerunde, Schritt (`branches.ts`, `quick/grilling-steps.ts`) | betroffen, auch in einer neuen Fassung angenommen | abgewiesen | nachgestellt |
| Formular, Feld (`quick/compose-tree.ts`) | betroffen, auch in einer neuen Fassung angenommen | abgewiesen | nachgestellt |
| Eigene Seite, Kennung der Frage (`custom-page.ts`, Verlust in `branches.ts` und `events.ts`) | betroffen: Entwurf und gesendete Antwort, auch in einer neuen Fassung angenommen | ebenso | nachgestellt |
| Eigene Seite, gemerkte Formularwerte (`guest-checkpoint.ts`) | betroffen | betroffen | nachgestellt |
| Eigene Seite, Daten einer Folgeaktion (`guest-bridge.ts`, `events.ts`, `proposalData` in `src/shared/contract/interactions.ts`) | betroffen | betroffen | nachgestellt für `guest-bridge.ts` und `events.ts`; `proposalData` nur gelesen |
| Bericht, Anmerkungen je Befund (`checkpoint.ts`) | Schema verliert sie | Schema verliert sie | am Schema nachgestellt; gelesen: Auf `main` schreibt keine Stelle dieses Feld, also heute kein Verlust für den Nutzer |
| Auswahl oder eigene Seite mit eigenem Antwortschema, das die Kennung nennt, unter `properties` oder `required` (`answer-schema.ts`) | abgewiesen | abgewiesen | Anlegen nachgestellt; ein Schema, das sie nicht nennt (`{"type": "object"}`), schützt nicht: Die eigene Seite wird angenommen und verliert die Antwort |
| Eigene Komponente, Feld (`components/definition.ts`) | abgewiesen | abgewiesen | gelesen, vorhandener Test |
| Kennung einer Option in Auswahl, Fragerunde und eigener Seite sowie in Einzelauswahl, Mehrfachauswahl und Rangfolge eines Formulars | nicht betroffen (steht als Wert, nicht als Schlüssel) | nicht betroffen | nachgestellt; bei der eigenen Seite nach dem Neustart nur gelesen, gesendet davor |
| Abschnitte einer neuen Fassung und Daten einer Vorlage (`sections.ts`, `mcp.ts`), Beispiel einer Vorlage (`templates/library.ts`) | keine Antwort des Nutzers | keine Antwort des Nutzers | gelesen: Die Werte kommen vom Agenten oder aus der Vorlage |
| Erlaubte Kopfzeilen eines Netzaufrufs (`network-access.ts`) | nicht betroffen (feste Namen) | nicht betroffen (feste Namen) | gelesen |
| Quiz (`quiz-run.ts`, `quiz-attempt.ts`, `quiz-answers.ts`, `quiz-scoring.ts`) | siehe Ticket 82 | siehe Ticket 82 | hier nicht erneut geprüft |

`__proto__` ist als Kennung eines Schritts, Felds oder einer Frage nicht erlaubt, weil sie mit `_` beginnt. In den gemerkten Werten und den Folgeaktionen einer eigenen Seite fällt es still weg (an `guest-bridge.ts` nachgestellt).

Ein anderer Feldname, den Minimap nicht erlaubt (etwa `_x` oder `mein feld`), verwirft dort die ganze Nachricht, also auch die übrigen Felder. `saveState` und `request` geben der Seite nichts zurück, und der Nutzer sieht keine Meldung (an `guest-bridge.ts` nachgestellt).

## Was passieren sollte

Was der Nutzer antwortet oder eingibt, geht nie still verloren. Eine neue Frage mit einer Kennung, die sich nicht als Schlüssel speichern lässt, weist Minimap ab und nennt dem Agenten das Feld, oder die Antwort bleibt auf dem ganzen Weg erhalten. Schon gespeicherte Fragen bleiben lesbar.

## Schritte zum Nachstellen

Eigene Seite, der schwerste Fall:

1. Eine eigene Seite anlegen (`type: custom`) mit der Frage `prototype` und den Optionen `x` und `y`, ohne eigenes Antwortschema.
2. Auf der Seite `x` wählen und im Rahmen senden.
3. Minimap zeigt die Frage als beantwortet. In `interactions.json` und in der Antwort an den Agenten steht `{}` statt `{"prototype": "x"}`. Mit `constructor` geschieht dasselbe.

Fragerunde:

1. Eine Fragerunde mit dem freiwilligen Schritt `prototype` und dem Pflichtschritt `b` anlegen.
2. Beide beantworten und jeweils „Weiter“ wählen, den Rahmen schließen, Minimap neu starten.
3. Die Antwort auf `prototype` fehlt. Senden gelingt und schickt nur die Antwort auf `b`.

Formular:

1. Ein Formular (`type: compose`) mit dem freiwilligen Textfeld `prototype` und der Auswahl `b` anlegen.
2. Beide ausfüllen, den Rahmen schließen, Minimap neu starten.
3. Der Text fehlt. Senden gelingt und schickt nur den Wert von `b`.
4. Ist `prototype` ein Pflichtfeld, bleibt Senden gesperrt, vor wie nach dem Neustart.

Felder einer eigenen Seite:

1. Die Seite merkt mit `minimap.saveState({ values: { prototype: 'Ada', ort: 'Bonn' } })` zwei Werte und wird neu geladen: `restoreState` gibt nur `ort` zurück.
2. Die Seite schlägt mit `minimap.request({ action: 'suche', prototype: 'Ada', ort: 'Bonn' })` eine Folgeaktion vor: Vorschlag und Ereignis enthalten nur `ort`.

## Abnahmekriterien

- [x] Tests stellen den Fehler für Fragerunde, Formular, Frage einer eigenen Seite, gemerkte Formularwerte und Daten einer Folgeaktion nach (vor dem Fix rot) und sind nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Tests vom Anlegen bis zum gespeicherten und wieder gelesenen Stand · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Für jede Kennung, die der Agent vergibt und die später Schlüssel einer Antwort wird (Schritt, Feld, Frage), gilt beim Anlegen und bei einer neuen Fassung: Entweder kommt die Antwort unverändert durch Vertrag, Speichern, Lesen und Übergabe an den Agenten, oder die Frage wird mit dem Pfad zum Feld abgewiesen.
  - Prüfung: review · Test für Schritt einer Fragerunde, Feld eines Formulars und Frage einer eigenen Seite (ohne Antwortschema und mit einem, das die Kennung nicht nennt), je beim Anlegen und bei einer neuen Fassung, mit jedem Namen aus `Object.prototype`, dazu `prototype` und eine gewöhnliche Kennung · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Gemerkte Werte und Folgeaktionen einer eigenen Seite kommen mit jedem erlaubten Feldnamen, auch `prototype` und `constructor`, unverändert zurück. Nennt die Seite einen nicht erlaubten Feldnamen (`__proto__`, `_x`), sieht der Nutzer im Rahmen der Frage eine Meldung mit dem Namen; weder ein einzelnes Feld noch die ganze Nachricht fällt still weg.
  - Prüfung: review · Test von der Nachricht der Seite bis zum wiederhergestellten Stand, zum Ereignis und zur Meldung im Rahmen · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Die Anmerkungen je Befund im gespeicherten Bericht behalten jeden Eintrag, dessen Befund ein Bericht führen darf.
  - Prüfung: standard · Test am Schema der gespeicherten Ansicht · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Eine schon gespeicherte Frage mit einer solchen Kennung öffnet sich weiter, und eine Antwort dazu bleibt erhalten oder wird mit einer sichtbaren Meldung abgelehnt. Ein auf `main` gespeicherter Formularentwurf, dessen Wert noch in der Datei steht, zeigt ihn wieder oder meldet dem Nutzer sichtbar, dass er nicht übernommen wurde.
  - Prüfung: review · Test mit gespeicherten Ständen von `main` je Art, beim Formular mit dem Wert zu `prototype` in der Datei · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Namen, die der Nutzer selbst frei wählt, werden durch den Fix nicht ohne sichtbare Meldung eingeschränkt.
  - Prüfung: review · Jede neue Prüfung daraufhin durchgesehen, ob ihr Name vom Agenten oder vom Nutzer kommt · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Wird eine Kennung abgewiesen, nennt die Beschreibung der Werkzeuge für Agenten die Regel.
  - Prüfung: standard · Inhalt verglichen · manual
  - Beleg: test · tests/unit/main/interaction-frame/grilling-answer-ids.test.ts, tests/unit/main/interaction-frame/form-answer-ids.test.ts, tests/unit/main/interaction-frame/custom-answer-ids.test.ts, tests/unit/main/interaction-frame/guest-field-names.test.ts; je Kriterium beurteilt im Review `m2-lieferungen-26-12.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur, dort Befund M2-48 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Behebung ist im Umbau (PR #369) vorgeschlagen; vor eigener Arbeit zuerst dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt über Controller, App-Rahmen, Vertrag des Fensters und Speicher mit Datei, ohne Oberfläche und ohne echte Seite: Browser und Nachrichten der Seite waren ersetzt. Über den Befund hinaus fiel dabei die Kennung der Frage einer eigenen Seite auf; dort geht die gesendete Antwort verloren, nicht nur der Entwurf.

25.12.2026 · Nach einem Review nachgestellt und ergänzt: Pflichtfelder und freiwillige Felder getrennt, Formularwert noch in der Datei, neue Fassungen, Optionen und Antwortschema. Die Meldung zu nicht erlaubten Feldnamen einer eigenen Seite ist neu im Kriterium: Ohne sie könnte ein Fix `__proto__` wie `_x` behandeln und still die ganze Nachricht verwerfen. Die Bedingung für den Senden-Knopf ist an `hasDraft` geprüft, nicht in der Oberfläche.

- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
