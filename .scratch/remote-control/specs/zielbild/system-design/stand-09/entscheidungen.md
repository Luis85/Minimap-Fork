# Stand 09 · Entscheidungen zur mobilen Chat-Übersicht

[Zum Rundgang](README.md) · [Technischer Ausgangspunkt von Stand 08](../stand-08/README.md#abgleich-mit-main)

| Ansicht | Entscheidung |
| --- | --- |
| Chats | Jeder Agent hat einen Namen, ein individuelles Profilbild und eine Rolle. Die Vorschau zeigt zuerst eine offene Frage, sonst die letzte Aktivität über eigene Sessions und Teilnahmen hinweg. |
| Agent | Ein dauerhafter Hauptchat steht über einer gemeinsamen Liste aller aktiven Sessions nach letzter Aktivität. Kleine Profilbilder zeigen die Beteiligten. |
| Gemeinsame Session | Eine Person sieht denselben Verlauf über alle beteiligten Agenten. Genau ein Agent koordiniert und antwortet standardmäßig. Eine gezielte Ansprache ändert die Verantwortung nicht. |
| Neue Session | Das Plus öffnet ein leeres Gespräch. Der ausgewählte Agent koordiniert. Die erste Nachricht legt die Session an. Der Titel entsteht aus dem Gespräch. |
| Hauptchat | Senden aktualisiert die kompakte Unterhaltung. Der vollständige Verlauf öffnet sich erst auf Wunsch. Hauptchat und neue Session behalten ihre Entwürfe unabhängig voneinander. |
| Rückkehr | Abgeschlossene Sessions wechseln automatisch ins Archiv. Suche und Verknüpfungen bleiben erhalten. Der Hauptchat wird nie archiviert. |

## Projektwissen ohne endlos wachsenden Kontext

Ein frisches Gespräch startet ohne die Nachrichten der vorherigen Session. Das berechtigte Projektwissen bleibt über die Minimap erreichbar. Die Verfügbarkeit eines Dokuments bedeutet nicht, dass sein gesamter Text bei jeder Anfrage mitgesendet wird.

1. Kurze Projektregeln und Einstiegspunkte aus der zutreffenden `AGENTS.md` nutzen. Ob der jeweilige Anbieter sie selbst lädt, muss die Integration klären. Bereits geladene Regeln nicht erneut einfügen.
2. Mit dem aktuellen Anliegen und ausdrücklich verknüpften Entitäten beginnen. Über den Knowledge Graph gezielt passende Entscheidungen und Quellen suchen, auch in abgeschlossenen Sessions.
3. Nur relevante Ausschnitte mit Quellenbezug innerhalb des verfügbaren Kontextbudgets laden. Bei Bedarf weitere Details nachschlagen. Zugriffsrechte bei jedem Abruf beachten.

Die Archivierung ändert die Sichtbarkeit in der aktiven Liste. Die Verbindungen zu Feature, Vorhaben, Beteiligten und Entscheidungen sollen bestehen bleiben.

## Vorschläge in der Demo

- Pro Agent und Projekt gibt es einen Hauptchat. Die Übersicht zeigt dessen letzte zwei Nachrichten. Eine Zielzeile am Composer macht den Empfänger trotz der anderen sichtbaren Sessions deutlich.
- Bei mehreren offenen Fragen gewinnt die jüngste. Der Lesestatus gilt für die Session, auch wenn sie in mehreren Agentenlisten erscheint. Eine gelesene Frage bleibt bis zur Antwort offen.
- Das erste Profilbild gehört dem verantwortlichen Agenten. In der Zeile sind höchstens zwei Bilder sichtbar. Die weiteren Namen stehen in den Details.
- Die Demo bietet „Session abschließen“ über den Titel an. Der Abschluss löst die Archivierung aus. Inaktivität allein schließt nichts ab. „Wieder öffnen“ reaktiviert dieselbe Session.

## Umfang

Nur der mobile Chat-Bereich ist interaktiv. Die eigenständige HTML-Datei nutzt Inter, Lucide und sechs eigens gezeichnete Profilbilder. Personen und Nachrichten sind fiktiv. Die Demo hält Eingaben im Arbeitsspeicher, simuliert Antworten und bildet Titel aus dem ersten Satz. Die Suche durchsucht nur die lokalen Beispiele. Es gibt keine echte Modellanbindung, Wissensabfrage, Synchronisierung oder dauerhafte Speicherung. Die produktive App bleibt unverändert.
