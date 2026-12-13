# Agent Inbox V2 ausprobieren

[Clickdummy öffnen](clickdummy.html) · [Entscheidungen](../../specs/agent-inbox-v2.md) · [Lieferplan](../../specs/inbox-v2-lieferplan.md) · [Protokoll](../../specs/inbox-v2-vertrag.md)

Die HTML-Datei lokal im Desktop-Browser öffnen. Keine Installation oder Verbindung erforderlich. Die Oberfläche übernimmt Rahmen, Tokens, Komponenten und Beispieldaten aus dem abgenommenen V1-Entwurf. Profile, Uhrzeiten, Protokolle und Nachrichten sind simuliert. V2.0 und V2.1 teilen eine Vorschau. Einstellungen enthalten auch spätere Optionen. Änderungen im Modell gelten bis zum Neuladen oder Szenariowechsel. „Prototyp“ oben rechts öffnet die Steuerung außerhalb der Inbox.

## Empfohlener Durchlauf

1. [Externe Übergabe](clickdummy.html#sim&panel) öffnen. Build ist ein unabhängiger Codex-Client. Im Panel „MCP“ und „Markdown“ einzeln aufklappen und mit dem Ereignisprotokoll vergleichen. Ab 1000 px stehen Panel und Inbox nebeneinander. In schmaleren Fenstern das Panel schließen. Die Antwort des Prüfers erscheint als vollständige Publikation.
2. Die Entscheidung beantworten. Der Prüfer veröffentlicht das Ergebnis für Build. Im Panel mit „Postfach lesen“ die an Build gerichteten Nachrichten abrufen. Neues Szenario setzt die Simulation zurück.
3. [Postfach](clickdummy.html#mailbox&panel) öffnen. Mit „Ausführen“ den Auftrag übernehmen, dann „Ergebnis bestätigen“ wählen und ausführen. Die Zustellung derselben Nachricht wechselt ihren Zustand.
4. [Entscheidung](clickdummy.html#chat=review) vertagen. Unter „⋯ → Vertagt“ wieder öffnen oder im Panel „Vertagtes fällig“ auslösen. Unter „⋯“ neben „Vertagen“ liegen weitere Aktionen. „Meinung einholen“ lässt die Entscheidung beim Menschen. „Weitergeben“ überträgt sie.
5. [Leeres Projekt](clickdummy.html#empty) öffnen, Agent anlegen, Profil speichern und im Verzeichnis eine Unterhaltung beginnen. In der Eingabe „⋯“ öffnen und „Antwort erwartet“ ausschalten. Senden und die Zustellung prüfen.
6. [Offline](clickdummy.html#offline&sim&panel) öffnen, die vorgemerkte Veröffentlichung prüfen und „Abgleichen“ wählen. Für lokale Publikation im Panel Markdown auswählen. Unter Einstellungen → Kommunikation die Vertrauensstufe wechseln.
7. Breite ändern, Unterhaltung und Details öffnen, über Zurück zur Liste. Titel, Text, Ticket oder `from:reviewer` suchen. Im Filtermenü kompakte Dichte und Listenbreite testen.

## Direkteinstiege

- [Alltag · 12 Unterhaltungen](clickdummy.html)
- [Leer](clickdummy.html#empty)
- [Ersteinrichtung](clickdummy.html#setup)
- [Last · 100 Unterhaltungen](clickdummy.html#stress)
- [Gemischte Anbieter](clickdummy.html#tab=agents)
- [Aufträge](clickdummy.html#tab=jobs)
- [Entscheidung](clickdummy.html#chat=review)
- [Aktivitätskette](clickdummy.html#chat=kette&details)
- [Fehler](clickdummy.html#errors&filter=failed)
- [Offline](clickdummy.html#offline&sim&panel)
- [Worktrees](clickdummy.html#worktree&chat=review&details)
- [Freigabe](clickdummy.html#permissions&tab=settings&section=rights)
- [Diagnose](clickdummy.html#errors&tab=settings&section=diagnosis)
- [Migration](clickdummy.html#migration&tab=settings&section=files)
- [Vertagt](clickdummy.html#snooze)
- [MCP-Übergabe](clickdummy.html#sim&panel)
- [Archiv](clickdummy.html#filter=archive)
- [MCP-Einrichtung](clickdummy.html#tab=settings&section=mcp)
- [Hell](clickdummy.html#filter=all&light)
- [Postfach übernehmen](clickdummy.html#mailbox&panel)
- [Registrierung](clickdummy.html#registration&tab=settings&section=mcp)
- [Unklarer Ausgang](clickdummy.html#chat=uebergabe)
- [20 Agenten](clickdummy.html#tab=agents&stress)
- [Kompakt](clickdummy.html#filter=all&compact)
- [Mehrere Empfänger](clickdummy.html#chat=runde&round)

## Dialoge und Einstellungen

- [Ansicht](clickdummy.html#dialog=filters) · [Ansicht unter Last, hell](clickdummy.html#stress&light&dialog=filters). Filter oder Schnellsuche öffnen die Treffer sofort. Dichte und Breite wirken direkt und gelten auch unter „Allgemein“. „Alle als gelesen markieren“ verlangt eine Bestätigung.
- [Neue Unterhaltung](clickdummy.html#dialog=new) · [Mit 20 Agenten](clickdummy.html#stress&dialog=new). Direkt die Nachricht schreiben, dann nach Namen suchen und Teilnehmer auswählen. Unter „Titel und Referenzen“ bei Bedarf einen Titel vergeben und Tickets verknüpfen.
- [Agent anlegen](clickdummy.html#dialog=template) · [Profil bearbeiten](clickdummy.html#dialog=agent:reviewer) · [Externes Postfach](clickdummy.html#dialog=agent:builder). Die Markdown-Vorschau folgt dem Entwurf. Modell und Vorlage stehen bei ausführbaren Profilen zur Verfügung.
- [Team](clickdummy.html#dialog=team) · [Kontaktmatrix](clickdummy.html#dialog=matrix) · [Zustellung](clickdummy.html#chat=runde&dialog=delivery) · [Weitergeben](clickdummy.html#chat=review&dialog=forward) · [Erledigen](clickdummy.html#chat=review&dialog=dismiss).
- [Allgemein](clickdummy.html#tab=settings) · [Ausführung und Grenzen](clickdummy.html#tab=settings&section=limits) · [Kommunikation](clickdummy.html#permissions&tab=settings&section=rights) · [Benachrichtigungen](clickdummy.html#tab=settings&section=alerts).
- [MCP und Verbindungen](clickdummy.html#tab=settings&section=mcp) · [Protokoll und Dateien](clickdummy.html#migration&tab=settings&section=files) · [Diagnose und Wiederherstellung](clickdummy.html#errors&tab=settings&section=diagnosis). Bei wenig Platz ersetzt die Bereichsauswahl die Navigation links.

## Prüfpunkte nach der Politur

- [Aktionsliste unter Last](clickdummy.html#stress&filter=needs) mit J und K durchgehen. Auch bei zwei Aufgaben in derselben Unterhaltung wechselt die Markierung je Aktion.
- [Entscheidung](clickdummy.html#chat=review) mit der Leertaste auswählen, mit den Pfeiltasten wechseln, mit Tab zur Anmerkung springen. Für „Eigene Antwort“ Text eingeben. „Entscheiden“ bleibt in der Unterhaltung. „Entscheiden und weiter“ öffnet die nächste Aufgabe.
- [Aufträge](clickdummy.html#tab=jobs) mit der [unklaren Zustellung](clickdummy.html#chat=uebergabe) vergleichen. Nach Q138 steht Amber für Aufmerksamkeit und Unklarheit, Blau für Arbeit, Grün für Erfolg und Rot für Fehler. Das Zustandswort bleibt sichtbar.

Die erste Prüfung ergab 24 von 40 Punkten nach Nielsen. Die größten Hürden waren doppelte Markierungen, Fokusverlust, eine verdeckte Aktion und die unklare Wirkung von „Und weiter“. Die Nachprüfung in Chromium umfasste alle 25 Szenarien bei 1280, 1030, 700 und 390 px Breite (je 900 px Höhe) sowie ausgewählte Klick- und Tastaturpfade. Der Kontrast der Uhrzeit in der gewählten Zeile stieg von 3,55 auf 5,66 zu 1 im dunklen und von 2,94 auf 5,27 zu 1 im hellen Design. Der Nutzer hat den Clickdummy am 12.12.2026 im Stand `3acd9d0d` [visuell abgenommen](../../issues/19-v2-clickdummy-v2-abnehmen.md).

## Umfang der Simulation

Die vier Ansichten, Eingaben, Übernahme, Bestätigung, Offline-Abgleich, Freigabe und Diagnose zeigen ausgewählte Pfade des Zielbilds. Der Simulator erzeugt Beispiele im Speicher. Er startet keine Provider, schreibt keine Projektdateien und ändert keine Berechtigungen. Die kopierbare Konfiguration enthält Platzhalter. Datei- und Ticketaktionen erscheinen im Ereignisprotokoll. Die Sessionansicht aus V1 dient der Orientierung. Bestehende interaktive Sessions lassen sich nicht als Inbox-Empfänger registrieren.

Die Simulation vereinfacht Zeit, Sortierung, Gruppierung, Suchoperatoren, Lesestand, mehrere Fenster und Rechte. Teamvorlagen und Profilverwaltung zeigen beispielhafte Auswahlen. Anspruchsablauf, parallele Fortsetzungsbedingungen, dauerhafte Speicherung, tatsächliche Migration, vollständige Übertragungsformate, Betriebssystemhinweise und gemessene Leistung erfordern die Umsetzung. Das Lastbild mit 100 Unterhaltungen und 20 Agenten ist eine Layoutprobe. Für die Abnahme sind die Szenarien in Ticket 19 und die technische Matrix getrennt zu prüfen.
