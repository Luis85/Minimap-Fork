# Zielbild für Remote Control

Entwurf vom 26.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386). Sitemap, Informationsarchitektur und Abläufe hat der Nutzer am selben Tag angenommen („das Zielbild passt so“); den Clickdummy mit Styleguide und Design-System danach ebenfalls („der Clickdummy passt so“). Am echten Handy ist er nicht geprüft. Es führt [#372](https://github.com/MichaelKayos/Minimap/pull/372) mit den Entwürfen zu Watcher, Server, Chatbaum, Backlog, Inbox über Git und Feedback zusammen: 30 Ansichten, davon 13 heute gebaut, 1 beschlossen und 16 geplant.

| Ergebnis | Kriterium |
| --- | --- |
| [User Flows mit Use-Cases](user-flows.md) | A1 |
| [Sitemap](sitemap.md) | A3 |
| [Informationsarchitektur](informationsarchitektur.md) | A4 |
| [Clickdummy](../../prototype/zielbild/README.md) | A2 |
| [Styleguide](styleguide.md) | A5 |
| [Design-System](design-system.md) | A6 |

## Der Aufbau in drei Sätzen

Man beginnt im **Haus** und wählt ein Projekt. Darin gibt es vier Reiter: **Chats** für die Gespräche, **Inbox** für die Agenten, **Backlog** für das, was entstehen soll und entsteht, **Einstellungen** für Projekt und Gerät. Chat und Pull Request sind mit einem Tipp verbunden, und „Zurück“ führt dorthin, woher man kam.

## Mehrere Pull Requests am 26.12.2026

Ein Arbeitsstand kann mehrere Pull Requests umfassen. Für jeden sieht man die jüngste Aktivität und gelangt direkt zu seiner Übersicht. [Ablauf 12](user-flows.md#uc12--mehrere-pull-requests-in-einem-arbeitsstand) zeigt die Produktsuche im Shop.

## Verfeinerung am 26.12.2026

- Beim Koppeln sind alle sechs Codefelder auch auf 320 Pixel breiten Geräten mindestens 44 mal 44 Pixel groß.
- Im Haus wählt man genau ein aktives Projekt. Alle weiteren Ansichten gehören zu den Projektdetails. Die Sammelansicht „Alle Projekte“ und die Projektfilter entfallen.
- Jeder Arbeitsstand gehört zu mindestens einem Pull Request. Lokale Pull Requests zählen mit und tragen das Wort „lokal“. Bei den Arbeitsständen ist die letzte Aktivität am Pull Request mit Zeitangabe sichtbar.
- Das Eingabefeld übernimmt den bestehenden Composer der Handyseite unverändert. „PR erstellen“ bleibt neben „Senden“.

## Entschieden am 26.12.2026

Der Nutzer hat die fünf Vorschläge angenommen.

| Frage | Entscheidung | Warum |
| --- | --- | --- |
| 1. Womit öffnet das Backlog? | Mit „Arbeitsstände“, danach „Planung“ und „Feature-Backlog“. | Dort steht, was dich braucht, und die Zahl am Reiter meint genau diese Liste. [#387](https://github.com/MichaelKayos/Minimap/pull/387) nennt den Feature-Backlog zuerst. |
| 2. Ersetzt die Karte die heutige Mindmap? | Ja: ein Baum mit zwei Ansichten, Liste und Karte, für Chats und Pull Requests. | Zwei Bilder desselben Gesprächs mit verschiedenen Regeln verwirren. „Zusammenführen“ zieht in die Karte um. |
| 3. Was steht neben „Senden“? | „PR erstellen“. Abgezweigt wird an den Antworten. | So sagt es dein Wunsch in 212, der noch nicht angenommen ist. [#385](https://github.com/MichaelKayos/Minimap/pull/385) wollte beide Knöpfe nebeneinander, das wird bei 320 px eng. |
| 4. Wo beginnt Feedback? | Im Chat unter „Mehr“ und in den Einstellungen. | Im Chatkopf stehen schon Status, Pull Request und Karte. [#390](https://github.com/MichaelKayos/Minimap/pull/390) schlägt einen eigenen Knopf dort vor. |
| 5. Gibt es am Haus „Weiter, wo du warst“? | Ja, eine Zeile über den Projekten. | 208 lässt jeden Start bei den Projekten beginnen. Mit der Zeile bleibt der Weg zurück zur letzten Arbeit ein Tipp. |

Damit gilt für 212 und [#385](https://github.com/MichaelKayos/Minimap/pull/385): Neben „Senden“ steht nur „PR erstellen“.

## Vorher entschieden

- Projektauswahl als Startseite, Haus ganz links, kein Projektschalter in den Einstellungen (remote-control/208).
- Chats behalten ihren Platz und werden per Ziehen sortiert (remote-control/210).
- Nuxt UI für die Handyseite und den Clickdummy ([#386](https://github.com/MichaelKayos/Minimap/pull/386)).
- Ein Baum mit Liste und Karte, der erste Chat ist die Wurzel (Entscheidungen 1 bis 4 aus [#385](https://github.com/MichaelKayos/Minimap/pull/385)).

## Annahmen

- Einen Watcher ändern braucht dieselben beiden Rechte wie einen Agenten; [#383](https://github.com/MichaelKayos/Minimap/pull/383) nennt sie noch nicht.
- „Feedback“ folgt nicht dem gewählten Projekt.
- Sortieren per Ziehen braucht dasselbe Recht wie Favoriten (210).

## Grundlage

Gelesen am 26.12.2026: #372 bei `d8d7042322` (Code und `docs/remote-control.md`), #383 bei `6089db8e71`, #384 bei `11beada3db`, #385 bei `73838d6910`, #387 bei `265c365a64`, #388 bei `62ad0ab349`, #390 bei `3ec9294838`. „Heute“ heißt: in #372 gebaut, noch nicht in `main`. Am Gerät ist nichts davon geprüft.
