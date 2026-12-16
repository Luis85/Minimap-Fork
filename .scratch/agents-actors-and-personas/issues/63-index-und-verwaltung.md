# 63: Gemeinsame Index- und CRUD-Ansichten für das Studio

**What to build:** Interviews, Features und Prototypen über denselben Listen- und Detailaufbau verwalten. Favoriten und die drei zuletzt verwendeten weiteren Einträge bilden je Abschnitt den Schnellzugriff.

**Type:** prototype

**Status:** needs-info

[I24–I26](../spec.md) · [Komponentenvertrag](../specs/index-und-verwaltung.md) · [Beispielbestand](../../design-studio/prototype/produktstudio-gesamt/clickdummy.html?bestand=gross#interviews)

## Abnahmekriterien

- [ ] Jeder ausgeklappte Abschnitt hält alle aktiven Favoriten vor drei weiteren zuletzt verwendeten Einträgen. Das Entfernen eines Sterns lässt keinen doppelten Eintrag zurück.
- [ ] „Alle anzeigen“ öffnet auch bei leerem Bestand den typgebundenen Index. Suche, Sortierung, Favoriten- und Archivfilter funktionieren für alle drei Arten.
- [ ] Der Name öffnet die Details, „Öffnen“ das Werkzeug. Die Detailansicht zeigt die Beziehungen und führt zur Bearbeitung. Der Rückweg erhält den Listenkontext.
- [ ] Alle drei Einstiege zum Anlegen respektieren Interview, Research-Start und Flow-Freigabe. Die Auswahl der Quelle erzeugt noch kein Feature und keinen Prototyp.
- [ ] Anzeigename und Notiz lassen sich ändern. Archivierung und Wiederherstellung betreffen genau eine Identität, einschließlich aller Versionen eines Prototyps. Verknüpfungen und Sterne bleiben erhalten.
- [ ] Für die App sind Präsentationskomponenten und fachliche Adapter getrennt spezifiziert. Die spätere Implementierung testet getrennte Adapter, Lade- und Fehlerzustände und den Schutz ungespeicherter Änderungen.

## Offene Entscheidungen vor der App-Umsetzung

- Welche Anzeigenamen, Notizen und Archivzustände gelten persönlich und welche für das Team?
- Wie werden schreibgeschützte und externe Prototypquellen dargestellt, wenn sie nicht mehr erreichbar sind?
- Wie soll die App mit laufenden Aufträgen zu inzwischen archivierten Einträgen umgehen?

## Comments

Die [Browserprobe](../../design-studio/prototype/produktstudio-gesamt/studio-flow.test.mjs) verwendet den gemeinsamen HTML-Clickdummy. Die produktiven Vue-Komponenten sind Gegenstand der späteren Umsetzung.
