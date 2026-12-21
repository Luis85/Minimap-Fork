# Vom Bildschirm zur zuständigen Funktion

Wenn im Systemmonitor eine lange Messung auffällt, beginnen drei Personen an verschiedenen Stellen. Eine Designerin möchte das Ergebnis besser erklären. Ein Entwickler möchte wissen, wo die Zeit verloren geht. Eine Erweiterungsautorin möchte dieselbe Messung für eine neue Funktion verwenden. Alle drei arbeiten an demselben Vorgang. Sie ändern unterschiedliche Module.

## Wer entscheidet was?

| Schicht | Besitzt | Darf kennen | Beispiel |
| --- | --- | --- | --- |
| Darstellung | Bedienung, Wortlaut, Fokus und Auswahl | Stores, Composables, reine Anzeigelogik und Katalog | [SystemMonitorPage.vue](../../src/renderer/src/components/system-monitor/SystemMonitorPage.vue) |
| Client im Fenster | Abo, Abmeldung und Verlauf der angezeigten Daten | Vertrag über den [einzigen App-Zugang](../../src/renderer/src/app/api.ts) | [use-system-monitor.ts](../../src/renderer/src/composables/use-system-monitor.ts) |
| Vertrag | Erlaubte Nachrichten, Schemas, Fehlergründe und Empfänger | reine Daten und Validierung | [monitor.ts](../../src/shared/contract/monitor.ts) |
| Fachmodul im Kern | Zulässigkeit, Zustandswechsel und Laufzeit seiner Arbeit | seine Ports, gemeinsame Regeln und die Einstiege benötigter Module | [system-monitor/index.ts](../../src/main/system-monitor/index.ts) |
| Port und Adapter | Der Port benennt den Bedarf. Der Adapter kennt Electron, das Betriebssystem oder einen Anbieter. | Adapter importieren Ports und gemeinsame Verträge | [ProcessMetrics](../../src/main/ports/process-metrics.ts) und [Electron-Adapter](../../src/main/adapters/electron/process-metrics.ts) |
| App-Zusammenbau | Auswahl der Adapter, Start, Verbindungen und geordnetes Ende | konkrete Implementierungen und Ports | [Einstieg](../../src/main/index.ts), [host-parts.ts](../../src/main/app/host-parts.ts), [compose.ts](../../src/main/app/compose.ts) |

**Plugins verbinden diese Schichten über definierte Beiträge.** Die [Beschreibung](../../src/shared/plugins/system-monitor/index.ts) nennt ID, Vertrag und Katalog. Der [Haupt-Teil](../../src/main/ipc/plugins/system-monitor/index.ts) verdrahtet die benötigten Ports und bindet das Modul an seinen Scope. Der [Renderer-Teil](../../src/renderer/src/plugins/system-monitor/index.ts) stellt die Ansicht bereit. Die App muss die Regeln der Seite nicht kennen. Andere Plugins greifen über registrierte Fähigkeiten oder den öffentlichen Vertrag zu.

## Ein Vorgang durch den Code

```mermaid
sequenceDiagram
    participant UI as Monitorseite
    participant IPC as Vertrag und Router
    participant Core as Systemmonitor
    participant Adapter as Prozessadapter
    UI->>IPC: monitor.watch
    IPC->>Core: watch(Fenster)
    loop nur bei sichtbarem Fenster
      Core->>Adapter: Prozesse und Terminalbäume lesen
      Adapter-->>Core: Werte oder nicht verfügbar
      Core-->>IPC: geprüfter MonitorSnapshot
      IPC-->>UI: monitor.snapshot
    end
    UI->>IPC: monitor.unwatch
    IPC->>Core: Abo beenden
```

Der [Router](../../src/main/ipc/router.ts) prüft Aufrufer und Eingabe. Die [Monitorroute](../../src/main/ipc/routes/monitor.ts) delegiert. Der [Monitor](../../src/main/system-monitor/monitor.ts) entscheidet, ob das Fenster sichtbar ist und ob ein Ergebnis noch ausgeliefert werden darf. Die [Messung](../../src/main/system-monitor/measure.ts) erstellt den Stand. Die [Diagnostik](../../src/main/diagnostics/index.ts) misst die Arbeit mit einem gemeinsamen Verlauf. Die Oberfläche formatiert die Daten. Eine Wiederholung der Darstellung löst keinen zweiten Messauftrag aus.

## Welchen Weg nehme ich?

| Änderung | Einstieg | Gegenprobe |
| --- | --- | --- |
| Wortlaut oder Format einer Dauer | Kataloge [Deutsch](../../src/shared/i18n/de/system-monitor.ts) und [Englisch](../../src/shared/i18n/en/system-monitor.ts), Darstellung | [Komponententest](../../tests/unit/renderer/src/components/system-monitor/SystemMonitorPage.test.ts) mit beiden Sprachen und fehlenden Werten |
| Sichtbarkeit, Messintervall, Abschalten | Fachmodul und Scope | [Leistungsvertrag](../../tests/unit/main/system-monitor/monitor.performance.test.ts) mit verborgener Seite und zweitem Fenster |
| Neues Datenfeld über Prozessgrenzen | [Anfrage oder Ereignis](anfrage-oder-ereignis.md), Schema und Verbraucher | Alte Nachricht ohne optionales Feld sowie ungültige neue Nachricht |
| Neue Betriebssystemfunktion | [Port mit Adapter](port-mit-adapter.md) | Testadapter liefert Erfolg, Verweigerung und fehlenden Wert |
| Funktion einer Erweiterung | [Neue Kern-Erweiterung](neue-kern-erweiterung.md) | Aktivieren, abschalten und erneut aktivieren ohne doppelte Ressourcen |
| Regel ohne Zugriff auf System oder Fenster | Reine Funktion wie [ECS-Verweise](../../src/shared/studio/ecs-identity.ts) | [Tabellentest](../../tests/unit/shared/studio/ecs-identity.test.ts) mit zwei Umgebungen und einer fehlenden Revision |

## Woran erkenne ich eine falsche Abhängigkeit?

- Eine Vue-Komponente entscheidet, ob ein Benutzer eine fremde Session ändern darf. Diese Prüfung gehört vor die Wirkung in das zuständige Fachmodul.
- Ein Plugin importiert das Verzeichnis eines zweiten Plugins. Zuerst klären, ob es einen Hinweis, eine Abfrage, einen Befehl oder einen austauschbaren Anbieter braucht. Die [Schnittstellenempfehlung](../../.scratch/architecture/research/plugin-app-core/schnittstellen.md) zeigt den jeweiligen Weg.
- Eine Messung verlangt das vollständige App-Objekt. Die Quelle erhält stattdessen nur den Messzugang. Das lesende Fenster erhält die freigegebene Projektion. Ein Protokolleintrag startet keinen Workflow.
- Ein neues Modul hat mehrere konkurrierende Einstiege. Unter `src/main/` beschreibt `index.ts` den Zugriff von außen. Interne Hilfen verbleiben im Modul. Für eine neue Zone das [Regelwerk](../architecture.md#richtung--werkzeug) und die Tests unter [tests/lint](../../tests/lint) prüfen.

## Geltungsbereich

Diese Karte erklärt den laufenden Code entlang eines Beispiels. Die [Architekturübersicht](../architecture.md) bleibt die Referenz für erlaubte Richtungen. Der [Integrationsplan](../../.scratch/architecture/specs/plugin-app-core.md) enthält die noch offenen Änderungen an Host, Kontext und Rechten. Für Messwerte aus weiteren Erweiterungen gilt der [Ausbauplan des Systemmonitors](../../.scratch/systemmonitor/specs/diagnostik.md).
