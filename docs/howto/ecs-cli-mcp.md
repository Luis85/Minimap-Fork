# Die Markierungsregel mit CLI und MCP untersuchen

Die [Operationsliste](../../src/shared/studio/ecs-operations.ts) definiert Namen, Eingaben, Ausgabeprüfung, Version und Handler. Die CLI im Programm der App und der vorhandene [Studio-MCP-Server](../../src/shared/studio/studio-mcp.ts) verwenden denselben Auswerter. Der Server bleibt der vorhandene stdio-Server `studio` mit `--minimap-mcp-server=studio`. Die öffentlichen Operationen benötigen kein sichtbares Fenster, keine Session und kein Projekt.

| Kennung | CLI nach `minimap ecs` | MCP | Wirkung |
| --- | --- | --- | --- |
| ecs.list | list | ecs_list | Öffentliche Komponente und System aus dem Register auflisten |
| ecs.inspect | inspect | ecs_inspect | Standardtabelle, eigene Kopie oder Komponente `studio:candidate` ansehen |
| ecs.edit | edit | ecs_edit | Kopie mit geändertem Mindestabstand und nächster Revision zurückgeben |
| ecs.simulate | simulate | ecs_simulate | Punkte und Schlüsselstatus auswerten |
| ecs.explain | explain | ecs_explain | Dieselbe Entscheidung mit Trefferzeile und Spur erklären |
| ecs.replay | replay | ecs_replay | Gespeicherte Eingaben gegen die gespeicherte Entscheidung prüfen |

## Beispiel

```sh
minimap ecs inspect
minimap ecs explain '{"version":1,"top":95,"second":64,"keyed":true}'
minimap ecs edit '{"expectedRevision":0,"gap":32}'
```

Die erste Erklärung liefert `attached`. Das Ergebnis von `edit` enthält `source` mit `revision` und dem serialisierten `draft`. Dieses Objekt im nächsten Aufruf als `source` neben den drei Eingaben übergeben. Dasselbe Beispiel ergibt jetzt `ambiguous`. Eine Änderung mit falscher `expectedRevision` liefert `conflict`. Bei nur einem Treffer ist `second` ausdrücklich `null`. Für die Wiedergabe enthält das Feld `record` die Studio-Prüfspur als JSON-Text.

Die CLI nimmt höchstens ein JSON-Argument und liefert ein Objekt mit `ok` und `result` oder einen geschlossenen `reason` mit Exitcode 1. Keine Geheimnisse in Kommandozeilen übergeben. MCP nutzt das normale Textformat des Studio-Servers und markiert Ablehnungen als Fehler. Der fachliche Erfolgswert ist identisch. Die Eingaben sind auf die eingebauten Definitionen und mitgelieferte Daten begrenzt. Es gibt keinen Dateizugriff. Die Revisionsprüfung gilt nur gegen die mitgelieferte Kopie. Sie ist keine Schreibfreigabe für ein Projekt. Der Aufruf ändert weder aktive Regeln noch die MCP-Konfiguration.

## Im Katalog der Agenten-API

Seit studio-ecs/33 stehen vier Operationen im gemeinsamen Katalog ([Definitionen](../../src/shared/agent-api/operations/ecs.ts), [Handler](../../src/main/agent-api/ecs/handlers.ts)). Der Server `minimap` bietet sie als Werkzeuge an, jeder Aufruf geht durch das Tor. Die Umgebung kommt aus dem Token, nie aus der Eingabe. Kein Aufruf braucht ein Fenster.

| Kennung | Stufe | Wirkung | Ohne App möglich | Eigene Gründe |
| --- | --- | --- | --- | --- |
| ecs.list | Ansicht | lesend | ja | keine |
| ecs.inspect | Sehen | lesend | nein | `unavailable`, `model-invalid` |
| ecs.edit | Steuern | schreibend | nein | dazu `revision-changed`, `incompatible-version`, `model-full` |
| ecs.simulate | Ansicht | lesend | ja | keine |

- `ecs.list`, `ecs.simulate` und die öffentlichen Definitionen von `ecs.inspect` antworten mit demselben Auswerter wie oben. `ecs.inspect` mit `id: "studio:model"` liest dazu das Produktmodell der Umgebung samt `expected` und aktiver Kopie.
- **`ecs.edit` ist im Katalog eine andere Operation als das öffentliche `edit`:** Sie speichert den Mindestabstand der Kopie als neue Revision im Produktmodell, über denselben Schreibweg wie das Studio. `expected` stammt aus `ecs.inspect` (`null`, solange es kein Modell gibt). Ein wiederholter oder veralteter Auftrag endet mit `revision-changed`, ein schon gespeicherter Wert mit `changed: false`. Beide schreiben nichts. Aktiviert wird nie.
- Das Modell liefert das Design-Studio als Beitrag `ecsModel` (Port [`EcsModel`](../../src/main/ports/ecs-model.ts)). Ist es aus, antworten Lesen und Ändern des Modells `unavailable`.
- Eine weitere Operation des Fachs folgt [Neue Operation der Agenten-API](neue-operation-der-agenten-api.md).

### Über CLI und MCP

Seit studio-ecs/35 entstehen Befehl und Werkzeug aus dem Katalog. Für denselben Aufrufer (Token je Session oder Client-Token) antworten Tor, `minimap ecs …`, der Server `minimap` über HTTP und über stdio gleich.

```sh
minimap ecs inspect --id studio:model --json
minimap ecs edit --expected '<expected aus inspect>' --gap 32 --json
minimap ecs simulate --top 95 --second null --keyed
```

Mit `--json` steht die Hülle `{ apiVersion, ok, result | reason }` auf stdout, auch bei einem Grund. Der Exitcode folgt der Klasse des Grundes: Eingabe 2, Zugriff 3, App 5, Konflikt 6, sonst 1. Fehlt der Zugriff, kommt sofort `access-pending`; das Programm wartet auf kein Fenster.

Welche Form ein Aufruf von `minimap ecs` hat:

| Aufruf | Antwort |
| --- | --- |
| mit Flags (auch `--json`, `--help`) | Katalog, durch das Tor |
| `list`, `inspect`, `edit`, `simulate` ohne Argument, mit Token | Katalog, durch das Tor |
| dieselben ohne Argument und ohne Token | öffentlich, wie oben auf dieser Seite |
| mit einem JSON-Argument, dazu `explain` und `replay` | öffentlich, wie oben auf dieser Seite |

In einer Session mit Token ändert sich damit `minimap ecs inspect` ohne Argument: Es verlangt die laufende App und die Stufe Sehen und gibt ohne `--json` nur den Wert aus. `minimap ecs inspect '{}'` antwortet wie bisher. Das Programm der App selbst (`ecs` als erstes Argument) und der Server `studio` kennen nur die öffentliche Form.

## Prüfweg

```sh
npx vitest run tests/unit/main/agent-api/ecs tests/unit/main/agent-api/face-parity.test.ts tests/unit/shared/agent-api tests/unit/main/studio/ecs-model.test.ts
```

Die [Tests am Tor](../../tests/unit/main/agent-api/ecs/ecs-handlers.test.ts) vergleichen Katalog und Handler (zur Laufzeit und beim Übersetzen), rufen eine unbekannte Operation, laufen ohne offenes Fenster und wiederholen einen Auftrag nacheinander und gleichzeitig.

Die [Parität der Zugänge](../../tests/unit/main/agent-api/face-parity.test.ts) ruft jede Operation des Katalogs über alle vier Zugänge, mit echten Tokens und offenen MCP-Verbindungen: zwei Clients mit verschiedenen Rechten, Widerruf zwischen Abfrage und Aktion (`no-caller`, bei beendeter Session `access-revoked`, nichts geschrieben), Gründe im JSON-Modus.

Grenzen: Die CLI läuft im Test im selben Prozess über eine Tür im Speicher. Das gebaute Programm ist unter Linux nur ohne laufende App probiert (öffentliche Form, `app-not-running`, `invalid-input`). Der Katalog kennt noch keine Abos; dass ein Widerruf sie beendet, gehört zu agenten-zugriff/38 und 42.
