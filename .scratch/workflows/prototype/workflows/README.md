# Workflows im Canvas

[Clickdummy öffnen](clickdummy.html) · [Entscheidungen Q1–90](../../spec.md)

Die HTML-Datei läuft direkt im Desktop-Browser, ohne Server oder Installation. Oben rechts zwischen Deutsch und Englisch wechseln. „Prototyp“ öffnet die Beispieldaten, die Liste simulierter Schreibvorgänge und „Zurücksetzen“. Neu laden verwirft Änderungen. Nur die Wahl zwischen Liste und Galerie bleibt im Browser erhalten.

## Rundgang

1. [Bibliothek](clickdummy.html#de) öffnen. Die Karten zeigen das tatsächliche Modell im Kleinformat. Auf die Vorschau klicken, über das Statuswort direkt in einen aktiven Lauf wechseln. Über das Menü duplizieren, Versionen vergleichen, dokumentieren, exportieren oder archivieren.
2. [Recherche konfigurieren](clickdummy.html#de&edit=0&node=1). Agent und Skill wählen, Variablen einfügen, „Bearbeiten“ für das große Promptfeld öffnen und den Test mit Beispieldaten starten. Unter „Konfiguration“ die Ausgabe festlegen. „Erweitert“ enthält Wiederholungen und Isolation.
3. [Leere Fläche](clickdummy.html#de&dialog=new) wählen, Namen bestätigen, Start aus der Palette auf die Fläche ziehen. Mit dem Plus am gewählten Element eine Agentenaufgabe und danach ein Ende einfügen. Zum manuellen Verbinden eine Aufgabe anklicken, „Verbinden“ wählen und auf das Ziel klicken. Eine Linie anklicken, um Ziel und Bedingung zu ändern. Mit Entf löschen, mit Strg/Cmd+Z zurückgehen, mit Strg/Cmd+Umschalt+Z wiederholen. Mausrad zoomt, Ziehen am Raster verschiebt die Ansicht. Zum Einpassen unten links klicken.
4. Prüfen und veröffentlichen. Im Freigabedialog eine Berechtigung abwählen und den Startversuch prüfen. Anschließend wieder freigeben. Änderungen am veröffentlichten Modell erzeugen einen Entwurf. Eine frühere Fassung über das Versionsmenü in einen Entwurf übernehmen.
5. [KI-Entwurf](clickdummy.html#de&dialog=aiNew) erzeugen. Im Editor eine Aufgabe wählen und über „Assistent“ eine Freigabe ergänzen. Vorschau annehmen oder schließen. Auch nach Übernahme lässt sich die Änderung zurücknehmen.
6. [Fehler simulieren](clickdummy.html#de&sim=1&scenario=2). Zweimal „Schritt“, dann „Wiederholen“. Über das Szenariomenü zwischen Erfolg, Rückfrage, Fehler, paralleler Arbeit, belegtem Agenten, fehlender Freigabe, Wiederherstellung, Budgetgrenze und Kompensation wechseln. Ein Szenariowechsel beginnt einen neuen Test. Bei Kompensation den Lauf abbrechen und das Aufräumen bestätigen.
7. [Lauf 42](clickdummy.html#de&run=42) öffnen, die Freigabe beantworten und „Schritt“ wählen. „Überarbeiten“ führt zurück zur Recherche. Über „Session öffnen“ den simulierten Arbeitsbereich einblenden. Die [Inbox](clickdummy.html#de&dialog=inbox) führt zur gleichen Rückfrage. Zeitverlauf, Variablen, Artefakte und Bericht im Inspektor ansehen.
8. [Paralleles Review](clickdummy.html#de&sim=2), [Autopilot](clickdummy.html#de&edit=4), [Verlauf](clickdummy.html#de&tab=2) und [Vorlagen](clickdummy.html#de&tab=3) prüfen.

## Weitere Einstiege

[Viele Einträge](clickdummy.html#de&stress) · [Leere Bibliothek](clickdummy.html#de&empty) · [Archiv](clickdummy.html#de&archive) · [Unbekannter Agent](clickdummy.html#de&missing&edit=0) · [Listenansicht](clickdummy.html#list) · [Prototyp-Leiste](clickdummy.html#de&panel)

## Grenzen der Simulation

- Projektname und Gestaltung stammen aus Minimap. Agenten, Aufgaben, Versionen, Zeiten, Verbrauch und Ergebnisse sind Beispieldaten. Die Arbeitsfläche verwendet eigenes SVG und JavaScript im Stil des bestehenden Canvas. Die Vue-Komponenten werden für den späteren Produktbau benötigt.
- Kein Zugriff auf Claude, MCP, Git, Shell oder echte Projektdateien. Ein lokaler XML-Import liest nur die gewählte Datei. Ein ausdrücklich ausgelöster Download schreibt die gewählte Beispieldatei. Speichern und Veröffentlichen erfolgen im Arbeitsspeicher.
- Die KI verwendet vordefinierte Antworten. Der Ablauf demonstriert ausgewählte Entscheidungen und parallele Aufgaben an den Beispielen. Keine allgemeine BPMN-Laufzeit, keine echte Wiederherstellung, Berechtigungsprüfung, Geheimnisverwaltung, Zeitplanung oder Git-Koordination.
- XML-Austausch umfasst einen vereinfachten Ausschnitt aus Knoten, Namen, Positionen und Sequenzflüssen. Spezifische Einstellungen, Erweiterungen und BPMN-DI werden nicht verlustfrei übertragen. Ausschließlich mit Testkopien verwenden. Paketimport und vollständiger Versionsvergleich gehören zum Produktentwurf.
- Status und Berichte dienen der Interaktionsprüfung. Sitzungen, Dateien und angrenzende Seiten zeigen nur die für den Rundgang benötigten Ausschnitte. Der Prototyp ist keine Produktionsfreigabe.
