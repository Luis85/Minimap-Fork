# Agenten-Chats in Remote Control Mobile

[Stand 09](../README.md) · [Prüfwege](../abnahme.md) · [App-Code](https://github.com/Luis85/Minimap-Fork/commit/0fc117b4e9cbb201307234abfbf3035055a7da4d)

Die Bilder zeigen den gebauten Handy-Client in Chromium mit einer nachgestellten Gegenstelle. Die Vorschau und die Nachrichten sind getrennte Testdaten. Ein echter Modelllauf und die Abnahme auf dem iPhone stehen aus.

## 1. Offene Fragen finden

Unter **Chats** die Ansicht **Agenten** wählen. Mia und Reviewer teilen ein Gespräch. Die offene Frage steht bei beiden, am Reiter zählt sie einmal. Der Baum bleibt über **Sessions** erreichbar.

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
