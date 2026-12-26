# 84: Das Beispiel für eigene Seiten, das Agenten kopieren sollen, meldet keine Auswahl

**What to build:** Kopiert ein Agent das Beispiel für eine eigene Seite aus `get_docs`, bleibt jeder Klick des Nutzers auf eine Option ohne Wirkung und ohne Meldung. Die Seite sieht richtig aus, aber die Auswahl kommt nie im Rahmen an.

**Type:** bug

**Status:** needs-triage

## Was passiert

Kopiert ein Agent das Beispiel für eine eigene Seite aus `get_docs`, bleibt jeder Klick des Nutzers auf eine Option ohne Wirkung und ohne Meldung. Die Seite sieht richtig aus, aber die Auswahl kommt nie im Rahmen an.

Das Beispiel (`get_docs` mit `path: "examples/custom"`) ruft `minimap.select('layout', [b.dataset.id])` auf. Das SDK der Seite nimmt aber nur ein Objekt: `minimap.select({ questionId: 'layout', optionIds: ['side'] })`. Vom falschen Aufruf bleibt nur der Text `'layout'` übrig, und Minimap verwirft die Nachricht.

Der Agent kann den Fehler nicht bemerken:

- `select` gibt nichts zurück und wirft nicht.
- Die richtige Form steht nirgends in den Texten für Agenten. `questionId` und `optionIds` kommen dort nicht vor; das falsche Beispiel ist die einzige Stelle, die den Aufruf zeigt.
- Die Prüfung vor dem Veröffentlichen lässt das Beispiel durch. Zuerst sucht sie im Quelltext nur die Wörter `minimap` und `select` (`checkAnswerPath` in `src/shared/interactions/package-resources.ts`). Danach lädt sie die Seite, wenn möglich, in einem isolierten Prüflauf; für den Antwortweg zählt dort nur, ob `minimap.select` aufrufbar ist. Die Form des Aufrufs prüft keiner der beiden Schritte.

Ursache: `CUSTOM_PAGE` in `src/shared/interactions/docs/examples.ts` (Zeile 45) passt nicht zu `select` in `guestSdkSource` und zu `selectionSchema` in `src/shared/interactions/guest-bridge.ts`. Der Test dazu (`tests/unit/main/interaction-mcp/docs.test.ts`) klickt nicht auf der Seite, er schickt die Antwort selbst mit `controller.submit`.

## Was passieren sollte

Das Beispiel funktioniert, wie es dasteht: Ein Klick wählt die Option im Rahmen, und der Nutzer kann sie senden. Ein Agent findet in der Beschreibung die genaue Form des Aufrufs.

## Schritte zum Nachstellen

1. Mit `get_docs {"path":"examples/custom"}` das Beispiel holen und den Aufruf `create_interaction` daraus unverändert schicken.
2. Die Frage in Minimap öffnen und auf der Seite „Sidebar“ anklicken.
3. Der Rahmen zeigt weiter „Keine Auswahl“. Eine Meldung erscheint nicht.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test, der das Skript der Beispielseite mit dem echten SDK ausführt, jeden Knopf klickt und die Nachricht mit dem echten Leser liest · manual
- [ ] Jeder Knopf des Beispiels wählt im Rahmen die passende Option. Nach dem Senden bekommt der Agent genau die Antwort, die das Beispiel nennt (`{"layout": "side"}` für „Sidebar“).
  - Prüfung: review · In der laufenden App angeklickt und gesendet, Antwort mit `get_response` gelesen · manual
- [ ] `get_docs` nennt die Form von `minimap.select` mit `questionId` und `optionIds`, und wohin beide Werte gehören. Ein Test vergleicht den genannten Aufruf mit dem, was der Leser annimmt, damit beide nicht wieder auseinanderlaufen.
  - Prüfung: standard · Inhalt verglichen, Test am Schema · manual
- [ ] Kein Text für Agenten und keine Testseite im Repository zeigt noch die Form mit zwei Argumenten, außer in einem Test, der genau sie prüft.
  - Prüfung: standard · Suche mit `git grep -nE 'minimap\??\.select\('` über `src/`, `tests/`, `fixtures/` und `docs/` (findet auch `minimap?.select(`), jeden Treffer gelesen · manual

## Comments

26.12.2026 · Aus der Freigabeprüfung am Schnitt des zweiten Meilensteins des Umbaus (`.scratch/architecture/reviews/release-umbau-m2-schnitt.md`, Branch `pr-369/release`), dort Befund REL-155 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `2c9c947ea`): das Skript der Beispielseite mit dem echten SDK ausgeführt, mit nachgebauten Knöpfen und ohne echten Browser. Der Klick schickte `{"v":1,"kind":"selection","selection":"layout"}`, `readGuestMessage` gab `undefined` zurück. Mit der Objektform kam die Auswahl an. Die Anzeige im Rahmen („Keine Auswahl“) ist nur gelesen.

26.12.2026 · Dieselbe falsche Form steht in Testseiten, etwa in `tests/unit/main/interaction-frame/next-version.test.ts`, `tests/unit/main/interaction-mcp/publication.test.ts` und `tests/unit/shared/interactions/package-resources.test.ts`. Dort klickt niemand, darum fiel sie nicht auf.

26.12.2026 · Kein Blocker. Nicht Teil dieses Tickets: Ob Minimap einem Nutzer oder Agenten meldet, dass eine Seite einen unbrauchbaren Aufruf schickt. [83](83-antworten-gehen-verloren.md) regelt das für nicht erlaubte Feldnamen, nicht für `select`.
