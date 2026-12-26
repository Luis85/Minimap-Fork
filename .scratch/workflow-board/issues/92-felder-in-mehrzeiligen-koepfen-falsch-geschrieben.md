# 92: Eine Änderung am Board beschädigt den Kopf von Tickets und `spec.md`, wenn er mehrzeilige Werte oder Klammern enthält

**What to build:** Steht im Kopf eines Tickets oder einer `spec.md` ein Wert über mehrere Zeilen oder der ganze Kopf in `{ … }`, schreibt Minimap ihn bei einer Änderung am Board falsch und meldet Erfolg. Danach ist der Kopf für andere Programme unlesbar oder sagt etwas anderes.

**Type:** bug

**Status:** needs-triage

## Was passiert

Im Kopf eines Tickets oder einer `spec.md` steht ein Wert über mehrere Zeilen (etwa `description: |`), oder der ganze Kopf steht in `{ … }`. Beides ist gültiges YAML. Ändert jemand über Minimap ein Feld in diesem Kopf, ersetzt die App nur die erste Zeile des Werts oder hängt eine Zeile an, die dort nicht stehen darf. Sie meldet Erfolg. Danach können andere Programme den Kopf nicht mehr lesen, oder sie lesen ohne Warnung einen falschen Wert.

Am Board fällt das kaum auf: Das Ticket oder Feature bleibt sichtbar, und das geänderte Feld zeigt den neuen Wert, weil Minimap den Kopf Zeile für Zeile liest. Der alte Text wird nicht gelöscht, seine Zeilen bleiben ohne ihr Feld im Kopf stehen.

| Kopf vorher | Handlung | Kopf nachher | Ein YAML-Leser |
| --- | --- | --- | --- |
| `description: \|`, darunter zwei Zeilen Text | Feature bearbeiten, Beschreibung „Neu“ | `description: Neu`, darunter die zwei alten Zeilen | liest „Neu Zeile 1 Zeile 2“ |
| `title: A`, dann `description: \|` mit zwei Zeilen | Feature bearbeiten, Beschreibung leeren | `title: A`, darunter die zwei alten Zeilen | liest als Titel „A Zeile 1 Zeile 2“ |
| `epic: >-`, darunter `alt` | Epic `farm` zuordnen | `epic: "farm"`, darunter `alt` | Fehler |
| `stage: >-`, darunter `ready` | Karte in die Spalte `build` ziehen | `stage: build`, darunter `ready` | liest „build ready“ |
| `sessions: [`, darunter zwei Einträge und `]` | Session verknüpfen | `sessions: ["<neu>"]`, darunter die alten Einträge und `]` | Fehler |
| `sessions:` als Liste mit einer Kommentarzeile darin | Session verknüpfen | neue Liste, darunter der Rest der alten ab dem Kommentar | Fehler |
| `{ title: A, description: B }` | Epic zuordnen, Autopilot einschalten, Session verknüpfen | dieselbe Zeile, darunter das neue Feld | Fehler |
| `{`, je Feld eine Zeile, `}` | Epic wechseln | Zeile ersetzt, das Komma am Ende fehlt | Fehler, außer das Feld war das letzte |

Steht der ganze Kopf in einer Zeile in Klammern, meldet „Aus Epic entfernen“ ebenfalls Erfolg, ändert aber nichts: Das Epic steht weiter in der Datei.

Zwei weitere Formen trifft es ebenso: einen Kopf, dessen Felder alle eingerückt sind, und Feldnamen in Anführungszeichen (`"stage": ready`, danach steht `stage` doppelt).

Schon beim Lesen versteht Minimap diese Formen nur zum Teil. Bei `description: |` zeigt es als Beschreibung „|“, bei `{ title: A, description: B }` keine Beschreibung und bei `status: >-` keinen Status. Von Listen über mehrere Zeilen in `[ … ]` oder mit einem Kommentar darin liest es nur den Anfang oder nichts. Wer die falsche Anzeige „|“ in „Feature bearbeiten“ berichtigt, löst genau den Schaden aus.

Betroffen sind alle Handlungen, die ein Feld im Kopf setzen oder entfernen:

- am Ticket: Karte verschieben, Status ändern, schließen, wieder öffnen, archivieren, zurückholen, Referenz oder Session hinzufügen oder entfernen, die Entscheidung im Review
- am Feature: Name und Beschreibung bearbeiten, Epic zuordnen oder entfernen, Autopilot und Fastlane, Session verknüpfen oder lösen, einstellen und wiederbeleben
- ohne Klick: Der Autopilot trägt beim Start eines Tickets Spalte und Session ein.
- Erweiterungen, die Tickets über `writeTicket` ändern

Kriterien abhaken, hinzufügen und entfernen ändert nur den Text unter dem Kopf und ist nicht betroffen. Richtig bleibt ein Kopf auch, wenn der mehrzeilige Wert in einem anderen Feld steht als dem geänderten und der Kopf nicht in Klammern steht.

Dasselbe macht das Skript des Skills `/idea`, wenn es ein vorhandenes Feature einem Epic zuordnet: Es setzt `epic: "…"` ungeprüft vor den ersten Eintrag. Bei einem Kopf in `{ … }` und bei einem eingerückten Kopf ist er danach ungültig, und der nächste Aufruf für dieses Feature bricht mit einem YAML-Fehler ab. Außerdem schreibt es eine Datei mit Windows-Zeilenenden (CRLF) ganz auf LF um.

Eine Sicherung legt Minimap nicht an. Über Git lässt sich nur zurückholen, was vorher committet war.

Ursache: `setField` und `removeField` in `src/shared/workflow/markdown.ts` finden ein Feld über einen Ausdruck, der nur seine erste Zeile und direkt folgende `- …`-Zeilen kennt. Fehlt es so, hängt `setField` eine Zeile an. Weder davor noch danach prüft jemand, ob der Kopf gültig ist; abgelehnt wird nur, wenn sich die Datei seit dem Lesen geändert hat oder die Handlung selbst nicht erlaubt ist. In `.claude/skills/idea/board.mjs` liest `board` den Kopf mit einem YAML-Leser, schreibt aber am Text vorbei an der Form.

## Was passieren sollte

Minimap ändert im Kopf genau das gemeinte Feld, mit allen Zeilen, die dazu gehören. Kann es ein Feld in dieser Form nicht sicher ändern, lehnt es die Handlung ab, nennt den Grund und lässt die Datei bytegleich. Das gilt auch für das Skript von `/idea`.

## Schritte zum Nachstellen

1. In einem Projekt `.scratch/a/spec.md` anlegen, mit diesem Kopf und darunter `# A`:

   ```yaml
   ---
   title: A
   description: |
     Zeile 1
     Zeile 2
   eigen: bleibt
   ---
   ```

2. In Minimap „Feature bearbeiten“ öffnen, die Beschreibung auf „Neu“ ändern und speichern. In der Datei steht `description: Neu`, und die beiden alten Zeilen folgen darunter.
3. Mit dem Ausgangskopf die Beschreibung leeren: Die beiden Zeilen stehen jetzt unter `title: A` und gehören damit zum Titel.
4. Als Kopf nur die Zeile `{ title: A, description: B }` nehmen und dem Feature ein Epic zuordnen: Unter der Klammer steht `epic: "…"`, der Kopf ist kein gültiges YAML mehr.
5. Für das Skript in einem leeren Ordner dieselbe `spec.md` wie in Schritt 4 und `.minimap/workflow.json` mit `{"epics":[{"id":"farm","title":"Farm"}]}` anlegen. Im Stamm dieses Repositorys zweimal ausführen: `node --input-type=module -e "import { board } from './.claude/skills/idea/board.mjs'; for (const edit of board('<ordner>', { feature: 'a', epic: 'farm' }).edits) edit()"`. Der erste Aufruf endet mit 0 und beschädigt den Kopf, der zweite bricht mit `YAMLParseError` ab.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über die echten Schreiber des Boards und über `board.mjs`, mit den Köpfen aus der Tabelle · manual
- [ ] Nach jeder Änderung, die Erfolg meldet, liest ein YAML-Leser den Kopf ohne Fehler: Das gemeinte Feld hat genau den neuen Wert oder fehlt, jedes andere Feld hat denselben Wert wie vorher. Das gilt für Blocktext (`|`, `>`, auch mit `-` und `+` und mit Leerzeilen), umbrochenen Text mit und ohne Anführungszeichen, Listen über mehrere Zeilen und mit Kommentaren, Köpfe in `{ … }` auf einer und mehreren Zeilen, eingerückte Köpfe und Feldnamen in Anführungszeichen.
  - Prüfung: review · Je Form das Feld setzen und entfernen, an erster, mittlerer und letzter Stelle, dazu ein fehlendes Feld; vorher und nachher mit einem YAML-Leser verglichen · manual
- [ ] Was sich in einer dieser Formen nicht sicher ändern lässt, bleibt bytegleich. Die Handlung scheitert sichtbar und nennt den Grund; das Board zeigt weiter den alten Stand. Besteht eine Handlung aus mehreren Feldern, wird entweder alles oder nichts davon in diese Datei geschrieben.
  - Prüfung: review · Je abgelehnter Form Datei davor und danach verglichen und die Meldung geprüft, auch bei zwei Feldern (Spalte und Session, Name und Beschreibung) und beim Zuordnen mehrerer Features, von denen eines abgelehnt wird · manual
- [ ] Bei einer gelungenen Änderung bleibt alles außerhalb des gemeinten Felds bytegleich: andere Felder, ihre Reihenfolge, Kommentare, Leerzeilen, BOM und Zeilenenden. Der Text unter dem Kopf ändert sich nur, wo die Handlung ihn heute schon ändert.
  - Prüfung: standard · Dateien mit LF, CRLF und BOM davor und danach verglichen · manual
- [ ] Jede oben genannte Handlung am Ticket und am Feature hält das ein, auch der Start durch den Autopiloten und Änderungen aus Erweiterungen. Lehnt Minimap das Eintragen beim Start ab, sagt der Autopilot das wie bei jedem anderen Fehler beim Eintragen.
  - Prüfung: review · Je Handlung mit einem mehrzeiligen Wert im gemeinten Feld und mit einem Kopf in Klammern · manual
- [ ] Das Skript von `/idea` hält dieselben Regeln ein: Es setzt `epic` richtig, oder es bricht mit einer Meldung ab, die Datei und Grund nennt, und hat dann weder `spec.md` noch Tickets oder `.minimap/workflow.json` geändert. Zeilenenden bleiben.
  - Prüfung: review · Kopf in Klammern, eingerückter Kopf, Blocktext und CRLF; dazu ein neues Epic zusammen mit einem abgelehnten Feature, Ordner davor und danach verglichen · manual
- [ ] Köpfe, wie Minimap sie selbst schreibt, werden bytegleich wie heute geändert.
  - Prüfung: standard · Vorhandene Tests der Board-Schreiber, `fixtures/workflow-changes/` und `.claude/skills/idea/idea.test.mjs` unverändert grün · manual

## Comments

26.12.2026 · Fund der Improvement-Sitzung zum Umbau der Zielarchitektur (PR #369). Der Fehler steckt schon in `main` (nachgestellt auf `b7c74b58d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Behebung ist im Umbau (PR #369) vorgesehen; am 26.12.2026 waren `setField`, `removeField` und `board.mjs` auf `pr-369/stand` noch gleich wie in `main`. Vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt, an einer Kopie von `main` mit den echten Schreibern des Boards auf echten Dateien, ohne Oberfläche: jede Zeile der Tabelle, dazu Status ändern, archivieren und zurückholen, Referenz hinzufügen, Session vom Feature lösen, einstellen, wiederbeleben, Kriterium abhaken, der eingerückte Kopf und Feldnamen in Anführungszeichen. Jeder Aufruf meldete `saved`. Kein Ticket und kein Feature verschwand, und kein alter Text ging aus der Datei verloren. `board.mjs` ist mit beiden Klammerformen, eingerücktem Kopf, Blocktext und CRLF ausgeführt; Blocktext in einem anderen Feld übersteht es.

26.12.2026 · Nur gelesen, nicht ausgeführt: schließen und wieder öffnen, Referenz oder Session vom Ticket entfernen, Fastlane, die Entscheidung im Review, der Start durch den Autopiloten (`src/main/autopilot/link-started.ts`) und `writeTicket` für Erweiterungen. Sie rufen dieselben Funktionen. Die Klicks in der Oberfläche sind ebenfalls nicht nachgestellt. Werkzeuge, mit denen Agenten Tickets über Minimap ändern, gibt es in `main` nicht.

26.12.2026 · In `.scratch/` von `main` kommt heute keine dieser Formen vor (geprüft: 2256 Dateien, Tickets, `spec.md` und `map.md`, davon 1506 mit Kopf). Betroffen sind also Projekte, in denen ein Mensch, ein Agent oder ein anderes Programm den Kopf so schreibt. Verwandt, aber ein anderer Fehler: [58](58-frontmatter-doppelte-schluessel-und-leerer-status.md) (doppelte Schlüssel).
