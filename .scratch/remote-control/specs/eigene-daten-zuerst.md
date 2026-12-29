# Eigene Daten zuerst

Minimap ist mit seinen eigenen Daten schnell und stabil. Was von außen kommt, etwa von GitHub, ergänzt eine Seite, hält sie aber nie auf und macht sie nie kaputt.

## Auftrag

Der Nutzer am 29.12.2026: „wir sollten auch das speichern und handling von chats verbessern. Große Dateien sorgen für bottlenecks. Mir gefallen ausserdem die loading skeletons nicht, sie wirken statisch und sind nicht informativ. Gerade weil wir viele lange ladepausen sehen müssen wir hier gute ux/ui anbieten und zusätzlich trotzdem die performance auf unserer seite verbessern. Remote abrufen darf die ui nicht blocken und darf nicht die seite kaputt machen. Externe daten unterstützen und ergänzen. Minimap ist aber stabil und performant mit seinen eigenen daten und schafft immer einen sinnvollen grundstand and informationen auf einer seite. Die app darf sich nicht langsam und sluggish anfühlen. Die stärke von lokalen daten muss ausgenutzt werden. Prozesse dürfen die UI nicht blockieren.“

## Anforderungen

- **A1** · muss · Jede Seite zeigt sofort, was der Rechner schon weiß. Kein leerer Bildschirm wartet auf GitHub oder einen anderen Dienst. · Quelle: Nutzer
- **A2** · muss · Daten von außen kommen an ihren Platz nach. Fehlen sie, sagt nur ihr Bereich das; der Rest bleibt benutzbar. · Quelle: Nutzer
- **A3** · muss · Älteres ist als älter erkennbar, mit Zeitpunkt. Eine Entscheidung mit Folgen, etwa ein Merge, prüft vorher den frischen Stand. · Quelle: Projektleitung, folgt aus A1
- **A4** · muss · Speichern, Auflisten und Abrufen halten weder die Oberfläche noch andere Anfragen auf. · Quelle: Nutzer
- **A5** · muss · Wo Warten nötig ist, sagt die Seite, worauf, und wirkt lebendig. · Quelle: Nutzer
- **A6** · muss · Der Aufwand richtet sich nach dem, was sich geändert hat, nicht nach der Menge aller Chats. · Quelle: Projektleitung, folgt aus A4

## Zielwerte (Vorschlag der Projektleitung)

| Was | Ziel |
| --- | --- |
| Eigene Daten nach dem Öffnen einer Seite | meist unter 0,3 s, 95 % unter 1 s |
| Längster Stillstand durch Minimap selbst | unter 0,1 s |
| Dauer eines Abrufs von außen | beliebig, ohne Folgen für den Rest der Seite |

## Teile

Alle vier kommen vor dem Merge von #372. Der Nutzer am 29.12.2026: „wir machen die besseren ladeansichten und die getrennten chats vor dem merge. UX/UI ist wichtig und blockiert, genau wie performance“

| Ticket | Was | Wann |
| --- | --- | --- |
| [371](../issues/371-chats-sichern-ohne-stillstand.md) | Chats sichern ohne Stillstand | #372 |
| [373](../issues/373-pull-request-sofort-aus-eigenen-daten.md) | Pull Request sofort aus eigenen Daten | #372 |
| [374](../issues/374-laden-das-etwas-sagt.md) | Laden, das etwas sagt | #372 |
| [375](../issues/375-jeder-chat-einzeln-gespeichert.md) | Jeder Chat einzeln gespeichert | #372 |

Dazu gehören 313 und 350 (Last im Hauptprozess), 358 und 359 (Senden), 367 (Freigaben). Die Nummer 372 bleibt frei, damit niemand sie mit dem Pull Request verwechselt.
