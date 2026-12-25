# 92: Feld namens „prototype“ oder „constructor“ verliert im Workflow seinen Wert oder sperrt die Entscheidung

**What to build:** Heißt ein Feld eines Workflows `prototype`, verschwindet der Wert, den der Nutzer bei einer Entscheidung einträgt, und der Lauf geht ohne ihn weiter oder bleibt stehen. Heißt es `constructor` oder ist es ein Pflichtfeld, lässt sich die Entscheidung gar nicht bestätigen. Minimap sagt in keinem Fall, woran es liegt.

**Type:** bug

**Status:** needs-triage

## Was passiert

Die Namen der Felder wählt, wer den Workflow bearbeitet: ein Mensch im Editor, oder ein Agent, der die Workflow-Datei im Projekt schreibt. Erlaubt ist jeder Name aus Buchstaben, Ziffern, `_` und `-`, der nicht mit einer Ziffer oder `-` beginnt. Der Editor nimmt also `prototype`, `constructor` und `__proto__` ohne Hinweis an, und der Workflow lässt sich veröffentlichen.

Mit so einem Namen passiert:

- **Entscheidung im Lauf, freiwilliges Feld `prototype`:** Der Nutzer trägt einen Wert ein und bestätigt. Minimap nimmt die Entscheidung an, der Wert fehlt im Lauf. Prüft danach eine Bedingung das Feld, bleibt der Lauf blockiert stehen. Ein folgender Schritt läuft ohne den Wert. Eine Entscheidungszeile in einer Datei bekommt eine leere Zelle.
- **Entscheidung im Lauf, Pflichtfeld `prototype` oder ein Feld `constructor` oder `__proto__`:** „Entscheidung abgeben“ bleibt bei „Bestätigen“ gesperrt, obwohl alles ausgefüllt ist, ohne Meldung. Bei `constructor` und `__proto__` gilt das auch für ein freiwilliges Feld, ob leer oder ausgefüllt. Der Lauf kommt hier nicht weiter.
- **Auslöser füllt ein Startfeld aus einem Ereignis:** Die Zuordnung zu so einem Feld fällt weg. Ist das Feld freiwillig, startet der Lauf ohne den Wert. Ist es Pflicht, lässt sich der Auslöser nicht einschalten.
- **Einzeltest einer Dienstaufgabe:** Eine Eingabe ohne Quelle kommt nicht an, oder der Test startet nicht („Bitte die Eingaben prüfen.“), obwohl sie ausgefüllt ist.
- **Dialog „Lauf starten“:** Ein Startfeld `constructor` ist mit `function Object() { [native code] }` vorbelegt. Ändert der Nutzer es nicht, startet der Lauf mit diesem Text. Bei `__proto__` steht dort `[object Object]`, und dieser Text wird auch gesendet, wenn der Nutzer etwas anderes eingibt.

Schwere: Der Fall ist selten, denn er braucht einen dieser Feldnamen. Kein Workflow und keine Vorlage in diesem Projekt nutzt einen. Am ehesten kommt `prototype` vor, etwa für „Link zum Prototyp“ oder „Prototyp nötig?“. Still verloren geht ein Wert bei freiwilligen Feldern; Pflichtfelder fangen den Verlust auf, führen aber in eine Sperre ohne Erklärung. Umgehen lässt er sich nur mit einem anderen Feldnamen in einer neuen Fassung, ein laufender Lauf hilft sich damit nicht.

### Ursache

1. `v.record` von Valibot überspringt die Schlüssel `__proto__`, `prototype` und `constructor` still. Es ist derselbe Fehler wie in agent-driven-interactions/82 und 83. Er trifft jede Stelle, an der der Feldname allein der Schlüssel ist.
2. Einige Stellen lesen einen Feldnamen aus einem gewöhnlichen Objekt, ohne zu prüfen, ob es ihn selbst enthält. Für `constructor`, `__proto__` und jeden anderen geerbten Namen, etwa `toString`, finden sie dann einen Wert, den niemand eingegeben hat.

Der Stand des Laufs selbst ist nicht betroffen: Dort heißen die Schlüssel `start.prototype` oder `<Schritt>.prototype`, und die bleiben erhalten.

### Welche Stellen betroffen sind

„Nachgestellt“ heißt: auf `main` (`b26e44f0d`) ausgeführt, mit dem Feldnamen `antwort` als Gegenprobe, der überall ankam. `src/shared/workflows/` ist mit `…/` abgekürzt.

| Stelle | `prototype` | `constructor` | Beleg |
| --- | --- | --- | --- |
| Antwort des Menschen (`…/decision.ts`) | freiwillig: Wert fehlt; Pflicht: abgelehnt | immer abgelehnt | nachgestellt: veröffentlicht, gestartet, beantwortet, Laufjournal neu gelesen, Bedingung, Folgeschritt und Entscheidungszeile |
| Fenster der Entscheidung (`WorkflowDecision.vue`, prüft mit `…/decision.ts`) | Pflicht: Knopf gesperrt | Knopf immer gesperrt | nachgestellt an der Komponente |
| Vorschlag des Agenten für ein Ausgabefeld (`…/proposal.ts`) | fehlt | fehlt | nachgestellt an der Funktion |
| Zuordnung im Auslöser (`…/triggers.ts`) | freiwillig: Lauf ohne Wert; Pflicht: `inputs` | ebenso | nachgestellt: eingeschaltet, Ereignis, Startwerte des Laufs |
| Vorgeschlagener Autopilot (`src/shared/agent-api/operations/propose-an-autopilot.ts`) | Zuordnung fehlt | Zuordnung fehlt | am Schema nachgestellt |
| Fehlende Pflichtfelder eines Autopiloten (`…/autopilots/form.ts`) | richtig gemeldet | gilt als zugeordnet, obwohl nichts zugeordnet ist | nachgestellt an der Funktion |
| Einzeltest einer Dienstaufgabe, Eingabe ohne Quelle (`src/shared/contract/workflow-runs.ts`) | freiwillig: Wert fehlt; Pflicht: `inputs` | ebenso | nachgestellt vom Vertrag bis zur Aufgabe |
| Dialog „Lauf starten“ (`RunStartDialog.vue`) | nicht betroffen | fremder Text vorbelegt und gesendet | nachgestellt an der Komponente |
| Eingreifer ändert Startwerte (`…/intercept.ts`) | nicht betroffen | Ändert er ein anderes Feld, gilt die Antwort als verboten, der Lauf hält an | nachgestellt über den Monitor |
| Inhalt einer HTTP-Anfrage (`…/external.ts`) | oberster Schlüssel fehlt, tiefer nicht | ebenso | nachgestellt an der Funktion; gelesen: Die Vorschau zeigt den gekürzten Inhalt, ohne Hinweis |
| Nutzlast eigener Ereignisse einer Erweiterung (`src/shared/contract/events/extension.ts`) | Feld fehlt | Feld fehlt | nur gelesen; den Namen wählt die Erweiterung |
| Beispielwerte der Dienstvorschau (`WorkflowServicePreview.vue`) | fehlt in der Vorschau | fehlt in der Vorschau | nur gelesen; kein Lauf beteiligt |
| Startwerte und Stand des Laufs (`src/shared/contract/workflow-runs.ts`, `…/engine/state.ts`) | nicht betroffen | nicht betroffen | nachgestellt vom Vertrag bis zum Folgeschritt und nach neuem Lesen |
| Einstellungen (`…/model.ts`), Antwort eines Eingreifers (`src/main/workflows/intercept/chain.ts`), wartende Startwerte (`src/main/ports/workflow-profile.ts`) | nicht betroffen | nicht betroffen | gelesen: Schlüssel sind feste Namen oder beginnen mit `start.` |

`__proto__` verhält sich wie `constructor`, mit zwei Unterschieden (nachgestellt): Im Dialog „Lauf starten“ geht auch ein eingegebener Wert verloren, und ein Eingreifer kann das Feld nicht ändern. Außerdem fehlt es im Ergebnis eines aufgerufenen Workflows (`src/main/workflows/monitor/children.ts`, nur gelesen).

`toString` überlebt `v.record`, zeigt aber die zweite Ursache (nachgestellt): Ein leeres freiwilliges Feld sperrt die Entscheidung, der Dialog „Lauf starten“ ist mit fremdem Text vorbelegt, und ein Eingreifer kann kein anderes Feld ändern.

## Was passieren sollte

Was der Nutzer einträgt oder ein Ereignis liefert, geht nie still verloren, und ein Feld enthält nie einen Wert, den niemand eingegeben hat. Entweder kommt der Wert unter jedem erlaubten Namen an, oder der Editor weist den Namen sichtbar ab und nennt das Feld. Veröffentlichte Fassungen und laufende Läufe mit so einem Feld bleiben lesbar.

## Schritte zum Nachstellen

Wert geht verloren:

1. Einen Workflow mit einer Aufgabe für einen Menschen anlegen, im „Ausgabeschema“ das freiwillige Textfeld `prototype`.
2. Dahinter ein Element „Exklusive Verzweigung“ mit der Bedingung `<Aufgabe>.prototype == "ja"` und einem Weg ohne Bedingung. Veröffentlichen, starten.
3. „Bestätigen“ wählen, `ja` und eine Begründung eintragen, abgeben.
4. Die Entscheidung gilt als übermittelt. Im Lauf fehlt der Wert, und er bleibt blockiert stehen. Mit dem Namen `antwort` läuft er über den Weg der Bedingung weiter.

Entscheidung gesperrt:

1. Dasselbe Feld als Pflichtfeld anlegen, oder ein freiwilliges Feld `constructor`.
2. Alles ausfüllen und „Bestätigen“ wählen: „Entscheidung abgeben“ bleibt gesperrt, ohne Meldung.

Fremder Text:

1. Einen Workflow mit dem Startfeld `constructor` veröffentlichen und „Lauf starten“ öffnen.
2. Das Feld enthält `function Object() { [native code] }`. Ohne Änderung starten: Der Lauf hat diesen Text als Startwert.

## Abnahmekriterien

- [ ] Tests stellen den Fehler für die Antwort des Menschen, den Vorschlag des Agenten, die Zuordnung im Auslöser, den Einzeltest und den Dialog „Lauf starten“ nach (vor dem Fix rot) und sind nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Tests vom Eingeben über Speichern und Wiederlesen bis zum Wert, den der nächste Schritt oder die Bedingung sieht · manual
- [ ] Für jeden Feldnamen gilt: Entweder kommt sein Wert auf jedem Weg der Tabelle unverändert an, oder der Name lässt sich nicht neu veröffentlichen und die Meldung nennt das Feld.
  - Prüfung: review · Test über Startfelder, Eingaben, Ausgaben und Felder der Entscheidung, je Pflicht und freiwillig, mit jedem Namen aus `Object.prototype`, dazu `prototype` und ein gewöhnlicher Name · manual
- [ ] Ein leeres Feld bleibt unter jedem erlaubten Namen leer: Kein Dialog belegt es mit fremdem Text vor, ein freiwilliges sperrt die Entscheidung nicht, und ein nicht zugeordnetes Pflichtfeld eines Autopiloten wird als fehlend gemeldet.
  - Prüfung: standard · Komponententests für Entscheidung und „Lauf starten“, Test der fehlenden Pflichtfelder · manual
- [ ] Ein Eingreifer kann ein Startfeld ändern, auch wenn ein anderes `constructor` oder `toString` heißt.
  - Prüfung: standard · Test über den Monitor · manual
- [ ] Der Inhalt einer HTTP-Anfrage geht mit allen Schlüsseln hinaus, oder die Aufgabe wird vor dem Veröffentlichen mit dem Namen des Schlüssels abgewiesen.
  - Prüfung: review · Test von der Einstellung bis zur gesendeten Anfrage · manual
- [ ] Eine schon veröffentlichte Fassung und ein laufender Lauf mit so einem Feld bleiben lesbar. Eine offene Entscheidung darin lässt sich abschließen, und der Wert kommt an oder der Nutzer sieht eine Meldung, die das Feld nennt.
  - Prüfung: review · Test mit einer veröffentlichten Datei und einem wartenden Lauf von `main` · manual
- [ ] Namen, die ein Mensch wählt, schränkt der Fix nie ohne sichtbare Meldung am Feld ein.
  - Prüfung: review · Jede neue Prüfung daraufhin durchgesehen; Komponententest der Meldung im Editor · manual

## Comments

25.12.2026 · Verdacht der Improvement-Sitzung beim Beheben von agent-driven-interactions/83, auf `main` (`b26e44f0d`) nachgestellt. Nach Entscheidung E279 bekommt der Fehler ein eigenes Ticket. Ob der Umbau der Zielarchitektur (PR #369) ihn mit behebt, ist offen; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Nachgestellt mit Bibliothek, Laufmonitor, Vertrag und Ablage in einer Datei, ohne die laufende App: Dienstaufgaben waren ersetzt, die Dialoge liefen als einzelne Komponenten. Der Verdacht zu Startwerten und Stand des Laufs hat sich nicht bestätigt, ihre Schlüssel tragen eine Vorsilbe. Neu dazu kam die zweite Ursache mit dem Dialog „Lauf starten“, den fehlenden Pflichtfeldern und dem Eingreifer.
