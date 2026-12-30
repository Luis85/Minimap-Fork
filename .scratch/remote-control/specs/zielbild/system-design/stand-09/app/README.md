# Agenten-Chats in Remote Control Mobile

[Stand 09](../README.md) · [Prüfwege](../abnahme.md) · [App-Code](https://github.com/Luis85/Minimap-Fork/tree/concept/system-design-minimap/src/renderer/src/phone)

Die Bilder zeigen den gebauten Handy-Client in Chromium mit einer nachgestellten Gegenstelle. Die Vorschau und die Nachrichten sind getrennte Testdaten. Ein echter Modelllauf und die Abnahme auf dem iPhone stehen aus.

## Ansichten wechseln

1. Im Gespräch, im Archiv oder in einem anderen Reiter unten auf **Chats** tippen. Die zuletzt gewählte Übersicht öffnet sich.
2. Noch einmal auf **Chats** tippen. Die Ansicht wechselt zwischen **Sessions** und **Agenten**. Sobald die Übersicht sichtbar ist, genügt dafür ein Tipp. Es gibt kein Zeitlimit.

Die Sprechblase steht für Sessions, der Roboter für Agenten. Oben steht die aktive Ansicht unter dem Projektnamen. Die Wahl bleibt beim Neuladen erhalten. Wer eine ältere Gegenstelle nutzt, behält den bisherigen Rücksprung zum letzten Chat.

![Sessions bei 390 Pixeln](390-sessions.png)

[Bei 320 Pixeln ansehen](320-sessions.png)

## 1. Offene Fragen finden

In der Session-Übersicht auf die Sprechblase tippen. Mia und Reviewer teilen ein Gespräch. Die offene Frage steht bei beiden, am Reiter zählt sie einmal. Ein Tipp auf den Roboter führt zurück zum Session-Baum.

![Agenten bei 390 Pixeln](390-list.png)

[Bei 320 Pixeln ansehen](320-list.png)

## 2. Beim Agenten weiterschreiben

**Reviewer** öffnen. Das Eingabefeld schreibt in den Hauptchat. Über **Verlauf öffnen** lässt sich die Unterhaltung einzeln lesen. Der Rechner liefert die letzten 50 Nachrichten und ältere offene Fragen.

![Reviewer bei 390 Pixeln](390-agent.png)

[Bei 320 Pixeln ansehen](320-agent.png)

## 3. Ein weiteres Thema beginnen

Auf **+** neben **Sessions** tippen. Mitlesende können vor dem ersten Senden ausgewählt werden. Bis dahin bleibt das Gespräch ein eigener Entwurf. Der Verlauf des Hauptchats wird nicht übernommen.

![Neue Session bei 390 Pixeln](390-fresh.png)

[Bei 320 Pixeln ansehen](320-fresh.png)

## 4. In der Gruppe antworten

Zurück und **Farbwahl** öffnen. Mia koordiniert. Eine Nachricht mit „@Reviewer Bitte prüfen“ richtet sich nur an Reviewer. Die nächste Nachricht geht wieder an Mia. Eine direkte Anrede lädt niemanden ein.

![Gruppe bei 390 Pixeln](390-group.png)

[Bei 320 Pixeln ansehen](320-group.png)

## 5. Frühere Themen wiederfinden

Zurück und **Archiv** öffnen. In diesem Beispiel ist es leer. Die Suche prüft auch ältere Nachrichtentexte im gewählten Projekt. Der Hauptchat bleibt aktiv.

![Archiv bei 390 Pixeln](390-archive.png)

[Bei 320 Pixeln ansehen](320-archive.png)

## Grenzen der ersten Umsetzung

- Die Ansicht ordnet Inbox-Gespräche anhand der Agentenadressen zu. Native Sessions ohne diese Zuordnung und Terminals bleiben im Baum. In bestehenden Gruppen koordiniert der erste eingetragene Agent.
- Die Initialen und Farben leiten sich aus dem Profil ab. Der Lesestand gilt während des Besuchs. Bei einem Neustart kann bereits Gelesenes wieder als ungelesen erscheinen.
- Pro Projekt liefert die Liste die jüngsten 200 Treffer sowie Hauptchats und offene Anfragen. Die Suche liefert Gesprächsvorschauen. Ein Sprung zur Fundstelle in älteren Nachrichten fehlt.
- Der Zugriff auf Projektwissen folgt den vorhandenen Agentenrechten und Werkzeugen. Ein eigener Wissensabruf mit Quellen- und Budgetnachweis bleibt offen.
