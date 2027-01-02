# Agenten-Chats in Remote Control Mobile

[Impeccable-Review](review.md) · [Stand 09](../README.md) · [Prüfwege](../abnahme.md) · [App-Code](https://github.com/Luis85/Minimap-Fork/tree/concept/system-design-minimap/src/renderer/src/phone)

Die Bilder zeigen den gebauten Handy-Client in Chromium mit einer nachgestellten Gegenstelle. Die Vorschau und die Nachrichten sind getrennte Testdaten. Ein echter Modelllauf und die Abnahme auf dem iPhone stehen aus.

## Projektstandard und Composer

1. **Chats → Reviewer → Profil** öffnen und **Standard für dieses Projekt** einschalten. Die Wahl gilt sofort auf diesem Gerät. Sie lässt sich im selben Profil ausschalten oder durch eine andere Wahl ersetzen.
2. Zur Übersicht zurückkehren. In Ruhe bleibt auch ein mehrzeiliger Entwurf einzeilig. Zum Schreiben ins Feld tippen. Erst dann erscheint die Agentenwahl.
3. Das Projekt erneut öffnen. Reviewer bleibt für neue Gespräche vorausgewählt. In Mias Hauptchat antwortet weiterhin Mia. Eine ausdrückliche Empfängerwahl geht vor.
4. Eine neue Session aus der Sessionliste oder dem freien Startformular beginnen. Mit gewähltem Agenten startet ein neues Gespräch. Über **Ohne Agent** im Menü stehen die bisherigen Startoptionen mit Modell und Anhängen zur Verfügung. Bei einer Fortsetzung, einer Freigabe und einer verknüpften Session bleibt das bisherige Ziel erhalten.

| Profil | Ruhend | Aktiv |
| --- | --- | --- |
| ![Projektstandard setzen](390-profile.png) | ![Einzeilige Eingabe](390-list.png) | ![Reviewer ist vorausgewählt](390-default.png) |
| [320 px](320-profile.png) | [320 px](320-list.png) | [320 px](320-default.png) |

## Agent anlegen und Empfänger wechseln

1. **Chats** öffnen. Oben rechts neben der Lupe auf **+** tippen. Auch ein Projekt ohne Kontakte bietet den Einstieg. Voraussetzung sind die Rechte für Start und Steuerung.
2. Name und Rolle eintragen und speichern. Das Profil bleibt für weitere Einstellungen oder eine erforderliche Freigabe offen. Zurück führt zum Verzeichnis und zum bisherigen Nachrichtenentwurf.
3. Im Chat von Reviewer ins Feld und dann über dem Text auf **Reviewer** tippen und **Mia** wählen. Der Zusatz **Hauptchat** zeigt, dass die Nachricht separat an Mia geht. Sie erhält ausschließlich den eingegebenen Text. Die Unterhaltung von Reviewer bleibt offen.
4. Zum Abbrechen wieder **Reviewer** wählen. Nach erfolgreichem Senden stellt der Composer das übliche Ziel wieder her.

| Übersicht | Agent anlegen | Nachricht an Mia |
| --- | --- | --- |
| ![Übersicht mit Plus](390-list.png) | ![Agent anlegen](390-create.png) | ![Separater Hauptchat](390-direct.png) |
| [320 px](320-list.png) · [390 px](390-list.png) | [320 px](320-create.png) · [390 px](390-create.png) | [320 px](320-direct.png) · [390 px](390-direct.png) |

### Wohin geht die Nachricht?

| Ausgangspunkt | Auswahl im Composer |
| --- | --- |
| Verzeichnis, neue Session oder neue Unterhaltung | Die erste Nachricht startet mit dem gewählten Agenten. |
| Gruppengespräch | Ein Mitglied antwortet in der Gruppe. Bei einem anderen Projektagenten steht **Hauptchat** an der Auswahl. |
| Session, Mindmap, Backlog oder verknüpfter Chat | **Standard** erhält die bisherige Aktion. Eine Agentenwahl sendet eine eigene Nachricht an dessen Hauptchat. |
| Offene Frage, Terminal oder angehängte Dateien | Für den Agenten öffnet sich ein getrennter Textentwurf. Die ursprüngliche Aktion, Eingabe und Anhänge bleiben erhalten. |

Die Auswahl hängt vom aktiven Projekt, den verfügbaren Kontakten und den Rechten des Geräts ab. Ein Wechsel vergibt keine neuen Rechte. Bei älteren Gegenstellen ohne Unterstützung für Agentenchats bleibt die bisherige Session-Funktion erhalten.

## Vom Hauptchat zur Session und zurück

**Reviewer** öffnen. Die Sprechblase mit Bild, Name und Zeit zeigt, wer geantwortet hat. Der Composer schreibt weiter in den Hauptchat. In der Liste darunter koordiniert Reviewer **Navigation prüfen** und liest bei **Farbwahl** mit. Die jüngste Aktivität steht oben. Über **Archiv** sind abgeschlossene Gespräche erreichbar.

| Hauptchat und Sessions | Navigation prüfen | Profil bearbeiten |
| --- | --- | --- |
| ![Hauptchat mit zwei Sessions](390-agent.png) | ![Einzelne Session](390-opened.png) | ![Agentenprofil](390-profile.png) |
| [320 px](320-agent.png) · [390 px](390-agent.png) | [320 px](320-opened.png) · [390 px](390-opened.png) | [320 px](320-profile.png) · [390 px](390-profile.png) |

1. Auf **Navigation prüfen** tippen. Das Gespräch öffnet sich, der Composer gehört jetzt zu dieser Session.
2. Zurück führt wieder zu Reviewer. Oben rechts öffnet das Profilsymbol das vorhandene Formular aus den Einstellungen.
3. Mit Schreibrechten die Beschreibung bearbeiten und speichern. Der Zurückpfeil führt wieder zum selben Agenten. Ohne Schreibrechte ist das Profil lesbar.

### Wenn eine Antwort länger dauert

| Nachrichten laden | Serverfehler | Nach dem Wiederholen |
| --- | --- | --- |
| ![Laden](390-loading.png) | ![Ladefehler](390-failed.png) | ![Agent arbeitet](390-working.png) |
| [320 px](320-loading.png) · [390 px](390-loading.png) | [320 px](320-failed.png) · [390 px](390-failed.png) | [320 px](320-working.png) · [390 px](390-working.png) |

Im Test antwortet die Gegenstelle nach 1,5 Sekunden mit einem Fehler. Die Sessionliste bleibt bedienbar und verschiebt sich beim Fehler um **0 Pixel** bei beiden Breiten. **Erneut versuchen** wechselt sofort zurück zur Ladeanzeige. Nach erfolgreichem Abruf zeigt der Kopf **Arbeitet**, sofern die Gegenstelle einen laufenden Auftrag meldet. Der Composer bleibt dann nutzbar.

Die Sendeanzeige beschreibt die Übertragung der Nachricht. Eine offene Anfrage hat Vorrang vor dem Arbeitsstatus. Bei einem Fehler in der Suche nennt die App den eingeschränkten Umfang der lokalen Ergebnisse und bietet eine Wiederholung an.

## Ansichten wechseln

Beim ersten Öffnen von **Chats** siehst du die Agenten, sobald der Rechner sie anbietet.

1. Im Gespräch, im Archiv oder in einem anderen Reiter unten auf **Chats** tippen. Die zuletzt gewählte Übersicht öffnet sich.
2. Noch einmal auf **Chats** tippen. Die Ansicht wechselt zwischen **Sessions** und **Agenten**. Sobald die Übersicht sichtbar ist, genügt dafür ein Tipp. Es gibt kein Zeitlimit.

Die Sprechblase steht für Sessions, der Roboter für Agenten. Oben steht die aktive Ansicht unter dem Projektnamen. Die Wahl bleibt beim Neuladen erhalten. Wer eine ältere Gegenstelle nutzt, behält den bisherigen Rücksprung zum letzten Chat.

![Sessions bei 390 Pixeln](390-sessions.png)

[Bei 320 Pixeln ansehen](320-sessions.png)

### Sessions nach Agent gruppieren

In **Sessions** die Gruppierung **Nach Agent** wählen. Jede aktive Agenten-Session steht einmal unter ihrer Leitung, einschließlich des Hauptchats. **Farbwahl** steht bei Mia. In der persönlichen Liste von Reviewer bleibt die Teilnahme sichtbar. Die Wahl der Gruppierung bleibt auf dem Gerät gespeichert.

Klassische Sessions und Terminals haben keine Agentenadresse. **Ohne Zuordnung** bewahrt ihre Hierarchie. Die manuelle Reihenfolge gilt für diese klassischen Gespräche. Bei Agenten gilt dann die Reihenfolge der Gegenstelle.

![Nach Agent gruppiert](390-owners.png)

[Bei 320 Pixeln ansehen](320-owners.png)

## 1. Offene Fragen finden

Oben im Filter **Alle**, **Ungelesen** oder **Fragen** wählen. Beide Übersichten verwenden die gleiche Komponente `FilterChip`. Die Suche bleibt oben rechts erreichbar.

Mia und Reviewer teilen ein Gespräch. Sobald mindestens zwei Agenten beteiligt sind, bekommt es automatisch eine Zeile unter **Gruppen**. Die Frage erscheint dort einmal. Beide Agenten behalten die Gruppe in ihrer Session-Liste. Ihre eigenen Vorschauen zeigen die letzte offene Frage aus direkten Gesprächen, sonst die letzte direkte Nachricht. Die Reihenfolge berücksichtigt auch die gemeinsame Arbeit.

![Agenten bei 390 Pixeln](390-list.png)

[Bei 320 Pixeln ansehen](320-list.png)

### Liste anpassen

Über **…** bei Reviewer **Zu Favoriten** wählen und Mia ausblenden. Der Stern verschiebt auch Gruppen zu den Favoriten. Unter **Ausgeblendete Agenten** lässt sich Mia wieder einblenden. Die Wahl gilt auf diesem Gerät je Projekt. Leere Bereiche bleiben verborgen. Ausblenden ändert keine Berechtigungen.

![Alle vier Bereiche](390-sections.png)

[Bei 320 Pixeln ansehen](320-sections.png)

### Direkt eine Session beginnen

In der Übersicht unten schreiben. Über dem Text zeigt der Menüknopf den Empfänger. Ohne Projektstandard ist **Minimap** vorausgewählt, ersatzweise der erste verfügbare Agent. Bei fehlendem Startrecht zeigt die App den Weg zu den Geräterechten.

![Empfänger wechseln](390-switch.png)

[Bei 320 Pixeln ansehen](320-switch.png)

**Mia** wählen. Der Text bleibt erhalten. Die erste Nachricht legt die Session an. Für die nächste neue Session ist wieder der Standard ausgewählt. Eine verknüpfte andere Session ruht in der Agentenansicht.

![Entwurf an Mia](390-compose.png)

[Bei 320 Pixeln ansehen](320-compose.png)

### Suchen

Die Lupe oben rechts öffnet die Suche. „Mia“ findet das Profil und die gemeinsame Unterhaltung. Das Schließen der Suche bewahrt Filter und Entwurf.

![Suchdialog](390-search.png)

[Bei 320 Pixeln ansehen](320-search.png)

## 2. Beim Agenten weiterschreiben

**Reviewer** öffnen. Das Eingabefeld schreibt in den Hauptchat. Über **Verlauf öffnen** lässt sich die Unterhaltung einzeln lesen. Der Rechner liefert die letzten 50 Nachrichten und ältere offene Fragen.

![Reviewer bei 390 Pixeln](390-agent.png)

[Bei 320 Pixeln ansehen](320-agent.png)

## 3. Ein weiteres Thema beginnen

Auf **+** neben **Sessions** tippen. Mitlesende können vor dem ersten Senden ausgewählt werden. Beim Zurückgehen bleiben sie gemeinsam mit dem Text am Entwurf. Bis dahin bleibt das Gespräch ein eigener Entwurf. Der Verlauf des Hauptchats wird nicht übernommen.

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
