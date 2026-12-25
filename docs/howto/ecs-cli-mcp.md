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
- **`ecs.edit` ist im Katalog eine andere Operation als `minimap ecs edit`:** Sie speichert den Mindestabstand der Kopie als neue Revision im Produktmodell, über denselben Schreibweg wie das Studio. `expected` stammt aus `ecs.inspect` (`null`, solange es kein Modell gibt). Ein wiederholter oder veralteter Auftrag endet mit `revision-changed`, ein schon gespeicherter Wert mit `changed: false`. Beide schreiben nichts. Aktiviert wird nie.
- Das Modell liefert das Design-Studio als Beitrag `ecsModel` (Port [`EcsModel`](../../src/main/ports/ecs-model.ts)). Ist es aus, antworten Lesen und Ändern des Modells `unavailable`.
- Eine weitere Operation des Fachs folgt [Neue Operation der Agenten-API](neue-operation-der-agenten-api.md).

Bis studio-ecs/35 beantwortet `minimap ecs …` weiter die öffentlichen Operationen dieser Seite, ohne Tor, auch wenn die Hilfe von `minimap` die Befehle des Katalogs nennt. `ecs.explain` und `ecs.replay` stehen nur dort und am Studio-Server.

## Prüfweg

```sh
npx vitest run tests/unit/main/agent-api/ecs tests/unit/shared/agent-api tests/unit/main/studio/ecs-model.test.ts
```

Die [Tests am Tor](../../tests/unit/main/agent-api/ecs/ecs-handlers.test.ts) vergleichen Katalog und Handler (zur Laufzeit und beim Übersetzen), rufen eine unbekannte Operation, laufen ohne offenes Fenster und wiederholen einen Auftrag nacheinander und gleichzeitig. Offen bis 35: Aufruf über das Programm `minimap`, Parität aller Zugänge und Widerruf bei laufendem Abo.
