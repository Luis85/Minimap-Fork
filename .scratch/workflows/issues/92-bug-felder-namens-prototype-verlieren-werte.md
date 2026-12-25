# 92: Feld namens „prototype“ oder „constructor“ verliert im Workflow seinen Wert oder sperrt die Entscheidung

**What to build:** Heißt ein Feld eines Workflows `prototype`, verschwindet der Wert, den der Nutzer bei einer Entscheidung einträgt, und der Lauf geht ohne ihn weiter oder bleibt stehen. Startet ein Ereignis den Lauf, kann er statt mit dessen Wert mit dem Vorgabewert des Felds laufen. Heißt es `constructor` oder ist es ein Pflichtfeld, lässt sich die Entscheidung gar nicht bestätigen. Minimap sagt in keinem Fall, woran es liegt.

**Type:** bug

**Status:** needs-triage

## Was passiert

Die Namen der Felder wählt, wer den Workflow bearbeitet: ein Mensch im Editor, oder ein Agent, der die Workflow-Datei im Projekt schreibt. Erlaubt ist jeder Name aus Buchstaben, Ziffern, `_` und `-`, der nicht mit einer Ziffer oder `-` beginnt. Der Editor nimmt also `prototype`, `constructor` und `__proto__` ohne Hinweis an, und der Workflow lässt sich veröffentlichen.

Mit so einem Namen passiert:

- **Entscheidung im Lauf, freiwilliges Feld `prototype`:** Der Nutzer trägt einen Wert ein und bestätigt. Minimap nimmt die Entscheidung an, der Wert fehlt im Lauf. Prüft danach eine Bedingung das Feld, bleibt der Lauf blockiert stehen. Ein folgender Schritt läuft ohne den Wert. Eine Entscheidungszeile in einer Datei bekommt eine leere Zelle.
- **Entscheidung im Lauf, Pflichtfeld `prototype` oder ein Feld `constructor` oder `__proto__`:** „Entscheidung abgeben“ bleibt bei „Bestätigen“ gesperrt, obwohl alles ausgefüllt ist, ohne Meldung. Bei `constructor` und `__proto__` gilt das auch für ein freiwilliges Feld, ob leer oder ausgefüllt. Der Lauf kommt hier nicht weiter.
- **Auslöser füllt ein Startfeld aus einem Ereignis:** Die Zuordnung zu so einem Feld fällt weg. Hat das Feld einen Vorgabewert, startet der Lauf still mit diesem statt mit dem Wert des Ereignisses, auch wenn es Pflicht ist. Ohne Vorgabewert startet er bei einem freiwilligen Feld ohne den Wert, bei einem Pflichtfeld lässt sich der Auslöser nicht einschalten. Bei `constructor` und `__proto__` zeigt die Auswahl der Zuordnung außerdem fremden Text als gewählte Quelle, obwohl nichts zugeordnet ist.
- **Einzeltest einer Dienstaufgabe:** Eine Eingabe ohne Quelle kommt nicht an. Hat sie einen Vorgabewert, läuft der Test still mit diesem, auch wenn sie Pflicht ist. Ist sie Pflicht und hat keinen, startet der Test nicht („Bitte die Eingaben prüfen.“), obwohl sie ausgefüllt ist.
- **Filter eines Auslösers für Ereignisse:** Ein Filter auf ein Feld `prototype`, `constructor` oder `__proto__` der Nutzlast fällt weg. Der Lauf startet dann auch bei Ereignissen, die nicht passen. Solche Felder kann nur ein eigenes Ereignis einer Erweiterung haben.
- **Dialog „Lauf starten“:** Ein Textfeld `constructor` ist mit `function Object() { [native code] }` vorbelegt. Ändert der Nutzer es nicht, startet der Lauf mit diesem Text. Bei `__proto__` steht dort `[object Object]`, und dieser Text wird auch gesendet, wenn der Nutzer etwas anderes eingibt. Ein Feld vom Typ Zahl oder Wahrheitswert sieht dagegen leer aus, der Start scheitert aber mit „Bitte die Eingaben prüfen.“, auch wenn es freiwillig ist. Bei `constructor` hilft es, einen Wert einzugeben, bei `__proto__` nicht.

Schwere: Der Fall ist selten, denn er braucht einen dieser Feldnamen. Kein Workflow und keine Vorlage in diesem Projekt nutzt einen. Am ehesten kommt `prototype` vor, etwa für „Link zum Prototyp“ oder „Prototyp nötig?“. Still verloren geht ein Wert bei freiwilligen Feldern, bei Auslöser und Einzeltest auch bei Pflichtfeldern mit Vorgabewert: Dort läuft es mit einem falschen Wert weiter. Pflichtfelder ohne Vorgabewert fangen den Verlust auf, bei der Entscheidung aber mit einer Sperre ohne Erklärung. Umgehen lässt er sich nur mit einem anderen Feldnamen in einer neuen Fassung, ein laufender Lauf hilft sich damit nicht.

### Ursache

1. `v.record` von Valibot überspringt die Schlüssel `__proto__`, `prototype` und `constructor` still. Es ist derselbe Fehler wie in agent-driven-interactions/82 und 83. Er trifft jede Stelle, an der der Feldname allein der Schlüssel ist. Beim Auslöser und beim Einzeltest setzt der Code für den fehlenden Wert danach den Vorgabewert ein (`src/main/workflows/monitor/inputs.ts`, `…/service.ts`).
2. Einige Stellen lesen einen Feldnamen aus einem gewöhnlichen Objekt, ohne zu prüfen, ob es ihn selbst enthält. Für `constructor`, `__proto__` und jeden anderen geerbten Namen, etwa `toString`, finden sie dann einen Wert, den niemand eingegeben hat.

Der Stand des Laufs selbst ist nicht betroffen: Dort heißen die Schlüssel `start.prototype` oder `<Schritt>.prototype`, und die bleiben erhalten.

### Welche Stellen betroffen sind

„Nachgestellt“ heißt: auf `main` (`b26e44f0d`) ausgeführt, mit dem Feldnamen `antwort` als Gegenprobe, der überall ankam. `src/shared/workflows/` ist mit `…/` abgekürzt.

| Stelle | `prototype` | `constructor` | Beleg |
| --- | --- | --- | --- |
| Antwort des Menschen (`…/decision.ts`) | freiwillig: Wert fehlt; Pflicht: abgelehnt | immer abgelehnt | nachgestellt: veröffentlicht, gestartet, beantwortet, Laufjournal neu gelesen, Bedingung, Folgeschritt und Entscheidungszeile |
| Fenster der Entscheidung (`WorkflowDecision.vue`, prüft mit `…/decision.ts`) | Pflicht: Knopf gesperrt | Knopf immer gesperrt | nachgestellt an der Komponente |
| Vorschlag des Agenten für ein Ausgabefeld (`…/proposal.ts`) | fehlt | fehlt | nachgestellt an der Funktion |
| Zuordnung im Auslöser (`…/triggers.ts`) | mit Vorgabe, auch Pflicht: Lauf mit der Vorgabe statt dem Wert; freiwillig ohne Vorgabe: Lauf ohne Wert; Pflicht ohne Vorgabe: `inputs` | ebenso | nachgestellt: eingeschaltet, Ereignis, Startwerte des Laufs |
| Auswahl der Zuordnung im Auslöser (`TriggerInputs.vue`) | richtig „Nicht zugeordnet“ | fremder Text als Quelle gewählt und in der Liste | nachgestellt an der Komponente |
| Filter eines Auslösers (`src/shared/contract/events/where.ts`) | fällt weg, ein unpassendes Ereignis startet den Lauf | ebenso | nachgestellt mit einem eigenen Ereignis einer Erweiterung: eingeschaltet, Ereignis, Lauf |
| Vorgeschlagener Autopilot (`src/shared/agent-api/operations/propose-an-autopilot.ts`) | Zuordnung fehlt; ein Filter darauf wird nicht mit `invalid-filter` abgewiesen, der Vorschlag entsteht ohne ihn | ebenso | Zuordnung am Schema, Filter vom Aufruf des Agenten bis zum Vorschlag nachgestellt |
| Fehlende Pflichtfelder eines Autopiloten (`missingInputs` in `…/autopilots/form.ts`) | richtig gemeldet | gilt als zugeordnet, obwohl nichts zugeordnet ist | nachgestellt an der Funktion |
| Ergänzte Zuordnungen eines Autopiloten (`withInputs` in `…/autopilots/form.ts`) | nicht betroffen | bei einem eigenen Ereignis einer Erweiterung entsteht eine Zuordnung, die niemand gewählt hat; beim Lesen der Definition fällt sie wieder weg | nachgestellt an der Funktion, Speichern nicht geprüft |
| Einzeltest einer Dienstaufgabe, Eingabe ohne Quelle (`src/shared/contract/workflow-runs.ts`) | mit Vorgabe, auch Pflicht: Vorgabe statt Eingabe; freiwillig ohne Vorgabe: Wert fehlt; Pflicht ohne Vorgabe: `inputs` | ebenso | nachgestellt vom Vertrag bis zur Aufgabe; die Vorgabe an Vertrag und `serviceInputs` |
| Dialog „Lauf starten“ (`RunStartDialog.vue`) | nicht betroffen | Text: fremder Text vorbelegt und gesendet; Zahl und Wahrheitswert: leer, Start scheitert | nachgestellt an der Komponente |
| Eingreifer ändert Startwerte (`…/intercept.ts`) | nicht betroffen | Ändert er ein anderes Feld, gilt die Antwort als verboten, der Lauf hält an | nachgestellt über den Monitor |
| Inhalt einer HTTP-Anfrage (`…/external.ts`) | oberster Schlüssel fehlt, tiefer nicht | ebenso | nachgestellt an der Funktion; gelesen: Die Vorschau zeigt den gekürzten Inhalt, ohne Hinweis |
| Nutzlast eigener Ereignisse einer Erweiterung (`src/shared/contract/events/extension.ts`) | Feld fehlt | Feld fehlt | nur gelesen; den Namen wählt die Erweiterung |
| Beispielwerte der Dienstvorschau (`WorkflowServicePreview.vue`) | fehlt in der Vorschau | fehlt in der Vorschau | nur gelesen; kein Lauf beteiligt |
| Startwerte und Stand des Laufs (`src/shared/contract/workflow-runs.ts`, `…/engine/state.ts`) | nicht betroffen | nicht betroffen | nachgestellt vom Vertrag bis zum Folgeschritt und nach neuem Lesen |
| Einstellungen (`…/model.ts`), Antwort eines Eingreifers (`src/main/workflows/intercept/chain.ts`), wartende Startwerte (`src/main/ports/workflow-profile.ts`) | nicht betroffen | nicht betroffen | gelesen: Schlüssel sind feste Namen oder beginnen mit `start.` |

`__proto__` verhält sich wie `constructor`, mit drei Unterschieden (nachgestellt): Im Dialog „Lauf starten“ geht auch ein eingegebener Wert verloren, ein Eingreifer kann das Feld nicht ändern, und `withInputs` legt dafür keine Zuordnung an. Außerdem fehlt es im Ergebnis eines aufgerufenen Workflows (`src/main/workflows/monitor/children.ts`, nur gelesen).

`toString` überlebt `v.record`, zeigt aber die zweite Ursache (nachgestellt): Ein leeres freiwilliges Feld sperrt die Entscheidung, der Dialog „Lauf starten“ und die Auswahl der Zuordnung verhalten sich wie bei `constructor`, und ein Eingreifer kann kein anderes Feld ändern. `missingInputs` meldet auch dieses Feld nicht als fehlend. Die Zuordnung, die `withInputs` dafür anlegt, macht den Auslöser ungültig. Ein Filter auf `toString` bei einem Ereignis des Kerns lässt die Prüfung des Workflows mit einem Fehler abbrechen (`whereProblem` in `where.ts`); der Vorschlag eines Agenten endet damit in `operation-failed` statt `invalid-filter`.

## Was passieren sollte

Was der Nutzer einträgt oder ein Ereignis liefert, geht nie still verloren, und ein Feld enthält nie einen Wert, den niemand eingegeben hat. Entweder kommt der Wert unter jedem erlaubten Namen an, oder der Editor weist den Namen sichtbar ab und nennt das Feld. Veröffentlichte Fassungen und laufende Läufe mit so einem Feld bleiben lesbar.

## Schritte zum Nachstellen

Wert geht verloren:

1. Einen Workflow mit einer Aufgabe für einen Menschen anlegen, „Abschluss“ auf „Bestätigung“, im „Ausgabeschema“ das freiwillige Textfeld `prototype`.
2. Dahinter ein Element „Exklusive Verzweigung“ mit der Bedingung `<Kennung der Aufgabe>.prototype == "ja"` und einem Weg ohne Bedingung. Gemeint ist die erzeugte Kennung (`w_…`), nicht der Name. Sie steht in der Workflow-Datei und bei einer Promptaufgabe in der Liste „Variable oder Ausgabe einfügen“. Veröffentlichen, starten.
3. „Bestätigen“ wählen, `ja` und eine Begründung eintragen, abgeben.
4. Die Entscheidung gilt als übermittelt. Im Lauf fehlt der Wert, und er bleibt blockiert stehen. Mit dem Namen `antwort` läuft er über den Weg der Bedingung weiter.

Vorgabewert statt Wert des Ereignisses:

1. Einen Workflow mit dem Startfeld `prototype` anlegen, Text, Pflicht, „Vorgabewert“ `VORGABE`. Als Auslöser das Ereignis „Ticket · Spalte gewechselt“ wählen und dem Feld „Neue Spalte“ zuordnen. Veröffentlichen, einschalten.
2. Ein Ticket in eine andere Spalte verschieben: Der Lauf startet mit `VORGABE`. Mit dem Namen `antwort` startet er mit der Spalte.

Entscheidung gesperrt:

1. Dasselbe Feld als Pflichtfeld anlegen, oder ein freiwilliges Feld `constructor`.
2. Alles ausfüllen und „Bestätigen“ wählen: „Entscheidung abgeben“ bleibt gesperrt, ohne Meldung.

Fremder Text:

1. Einen Workflow mit dem Startfeld `constructor` vom Typ Text veröffentlichen und „Lauf starten“ öffnen.
2. Das Feld enthält `function Object() { [native code] }`. Ohne Änderung starten: Der Lauf hat diesen Text als Startwert.

## Abnahmekriterien

- [ ] Tests stellen den Fehler für die Antwort des Menschen, den Vorschlag des Agenten, die Zuordnung im Auslöser, den Einzeltest und den Dialog „Lauf starten“ nach (vor dem Fix rot) und sind nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Tests vom Eingeben über Speichern und Wiederlesen bis zum Wert, den der nächste Schritt oder die Bedingung sieht · manual
- [ ] Für jeden Feldnamen gilt: Entweder kommt sein Wert auf jedem Weg der Tabelle unverändert an, oder der Name lässt sich nicht neu veröffentlichen und die Meldung nennt das Feld.
  - Prüfung: review · Test über Startfelder, Eingaben, Ausgaben und Felder der Entscheidung, je Pflicht und freiwillig, mit und ohne Vorgabewert, mit jedem Namen aus `Object.prototype`, dazu `prototype` und ein gewöhnlicher Name · manual
- [ ] Ein leeres Feld bleibt unter jedem erlaubten Namen leer: Kein Dialog belegt es mit fremdem Text vor, ein freiwilliges sperrt weder die Entscheidung noch „Lauf starten“, die Zuordnung im Auslöser zeigt „Nicht zugeordnet“, niemand bekommt eine Zuordnung, die er nicht gewählt hat, und ein nicht zugeordnetes Pflichtfeld eines Autopiloten wird als fehlend gemeldet.
  - Prüfung: standard · Komponententests für Entscheidung, „Lauf starten“ und Zuordnung im Auslöser mit den Feldtypen Text, Zahl und Wahrheitswert, Tests der fehlenden Pflichtfelder und der ergänzten Zuordnungen · manual
- [ ] Ein Filter auf ein Feld der Nutzlast fällt nie still weg: Er wirkt, oder er wird mit dem Namen des Felds abgewiesen. Ein Feld, das ein Ereignis des Kerns nicht hat, weist auch der Vorschlag eines Agenten mit `invalid-filter` ab.
  - Prüfung: standard · Test vom Ereignis bis zum Lauf und vom Vorschlag bis zur Antwort, mit `prototype`, `constructor`, `__proto__`, `toString` und einem gewöhnlichen Namen · manual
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

25.12.2026 · Nach einem Review nachgestellt und ergänzt: Vorgabewerte (der Lauf startet mit einem falschen Wert, auch bei Pflichtfeldern), Auswahl der Zuordnung, ergänzte Zuordnungen, Zahl und Wahrheitswert im Dialog „Lauf starten“ und der Filter eines Auslösers. Der Filter lässt nicht nur am Schema mehr durch: Ein unpassendes Ereignis hat den Lauf gestartet. Die Schritte zum Nachstellen sind am Code vervollständigt, nicht in der laufenden App durchgespielt.
