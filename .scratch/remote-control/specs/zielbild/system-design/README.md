# System Design Minimap

**[Stand 09 · Mit Mia im Gespräch](stand-09/README.md)** · [Entscheidungen](stand-09/entscheidungen.md) · [Mobile Demo](stand-09/Chats.html)

**[Stand 08 · Chats nach Agenten](stand-08/README.md)** · [Mobile Demo](stand-08/Chats.html)

**[Stand 07 · Erst schreiben, dann entscheiden](stand-07/README.md)** · [Entscheidungen](stand-07/entscheidungen.md) · [Handy und Desktop im PDF](stand-07/Stand-07.pdf)

**[Stand 06 · Ein Composer für die ganze App](stand-06/README.md)** · [Entscheidungen](stand-06/entscheidungen.md) · [Handy und Desktop im PDF](stand-06/Stand-06.pdf)

**[Stand 05 · Vom Feedback zum nächsten Vorhaben](stand-05/README.md)** · [Ein Bild fürs Handy](stand-05/weg.png) · [Entscheidungen](stand-05/entscheidungen.md) · [PDF](stand-05/Stand-05.pdf)

Stand 05 vereinfacht den Ablauf aus Stand 04. Die Recherche bleibt als Grundlage verlinkt.

**[Stand 04 · Mobile Prüfung und Übernahme](stand-04/README.md)** · [Ein Bild fürs Handy](stand-04/weg.png) · [Nutzerprobleme und Quellen](stand-04/recherche.md) · [PDF](stand-04/Stand-04.pdf)

**[Stand 03 · Die erste Idee ist schon ein Vorhaben](stand-03/README.md)** · [Am Handy ansehen](stand-03/weg.png) · [PDF](stand-03/Stand-03.pdf)

Stand 03 beschreibt den aktuellen Einstieg. Die folgenden Stände dokumentieren den Weg dahin.

**[Stand 02 · Vom Öffnen der App zum ersten Vorhaben](stand-02/README.md)** · [Neun Bilder](stand-02/uebersicht.png) · [PDF](stand-02/Stand-02.pdf)

**Stand 01 · Idee → Vorhaben → Ergebnis**

Ein Beispiel aus einer WG führt vom ersten Gespräch bis zur nutzbaren Einkaufsliste. Das Board ist ein eigenständiger Konzeptentwurf zur Diskussion. Die Bilder und Fragen lassen sich direkt auf GitHub lesen.

![Von der Idee zum Ergebnis](uebersicht.png)

## Was soll im Alltag leichter werden?

1. **Idee** – „Wir kaufen oft doppelt ein.“ Der erste Satz bleibt als Gespräch auf der Projektkarte erhalten.
2. **Vorhaben** – „Einkäufe gemeinsam abhaken.“ In Work laufen Entwurf, Vorschau, Aufgaben und Prüfungen zusammen. Der Mensch entscheidet über die Übernahme.
3. **Ergebnis** – „Alle sehen, was schon im Korb liegt.“ Unter Features bleiben die Funktion, die Entscheidungen und ihre Geschichte nachvollziehbar.

## Was möchtest du prüfen?

- **Einstieg** – Fühlt sich die Einrichtung noch wie ein Gespräch an? Wer sie überspringt, startet mit Standardwerten und kann ohne KI arbeiten.
- **Vorhaben** – Ist klar, was als Nächstes zu tun ist und wer entscheidet?
- **Ergebnis** – Was muss am Feature erhalten bleiben, damit das nächste Vorhaben darauf aufbauen kann?

<details>
<summary>Die zwölf Schritte auf dem Handy ansehen</summary>

![Zwölf Schritte mit Rückwegen](ablauf.png)

</details>

<details>
<summary>Die Detailansicht des Vorhabens ansehen</summary>

![Vorhaben mit Fortschritt, Prüfungen, Material und Sitzungen](vorhaben.png)

</details>

## Durchgehen und kommentieren

- [PDF mit Übersicht und 25 Detailseiten](Minimap.pdf) direkt auf GitHub öffnen.
- [Interaktives Board](Minimap.html) über „Download raw file“ herunterladen und lokal im Browser öffnen. Die GitHub-Dateiansicht zeigt den Quelltext. Die Demo benötigt kein Netz und speichert Eingaben nur bis zum Neuladen.
- Im Entwurfs-PR einen Kommentar mit Stand, Schritt, Beobachtung und Verbesserungsidee hinterlassen. Für eine konkrete Textstelle unter „Files changed“ die Zeile auswählen. Der PR kann dabei im Entwurf bleiben.

## Systemblick

Ein Feature kann mehrere Vorhaben umfassen. Sobald das Ziel feststeht, erhält ein Vorhaben bei angebundener Infrastruktur einen Draft PR mit einem gemeinsamen Fortschritt und einem eigenen Worktree. Ohne Git bleibt das Vorhaben lokal. Ein lokaler Abschluss bestätigt keine externe Übernahme.

Das Produkttrio erkundet die nächste Idee, während die Umsetzung läuft. Jeder Chat erweitert den Wissensgraphen. KI-Verbindung, Agenten, Studio und Übernahme sind im Board simuliert. Die Klickwege verwenden die Einkaufsliste als festes Beispiel.

## Zwischenstände

| Stand | Gegenstand | Review |
| --- | --- | --- |
| 01 | Drei Phasen, Einstieg, Vorhaben, Work und Features, Produkttrio | Idee → Vorhaben → Ergebnis |
| [02](stand-02/README.md) | Erststart und manuelle Anlage des Vorhabens | Durch Stand 03 abgelöst |
| [03](stand-03/README.md) | Sofortiges Vorhaben, lebender Entwurf und letzter Chat | Ist die Übersicht über den Titel auffindbar? |
| [04](stand-04/README.md) | Fachliche Prüfung, technische Freigabe, Übernahme und Veröffentlichung | Was bewirkt die eigene Entscheidung? |
| [05](stand-05/README.md) | Feedback im Chat, Vollbildvorschau, Freigabekarte und Feature-Chat | Wie entsteht aus dem Ergebnis die nächste Idee? |
| [06](stand-06/README.md) | Composer auf Handy und Desktop | Wo landet meine Eingabe? |
| [07](stand-07/README.md) | Vereinfachter Composer, Verweise und Freigaben | Ist vor dem Senden klar, was passiert? |
| [08](stand-08/README.md) | Mobile Chat-Übersicht nach Agenten | Ist klar, in welcher Session die Nachricht landet? |
| [09](stand-09/README.md) | Hauptchat, Gruppen und Archiv | Wer erhält die nächste Nachricht? |
