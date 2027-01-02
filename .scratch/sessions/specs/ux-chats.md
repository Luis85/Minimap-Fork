# Chats verständlich machen

**Stand 1. Januar 2027, Vorschlag des UX Designers auf Auftrag des Nutzers.** Entwürfe zum [Zielbild der Session](../../../docs/adr/0066-zielbild-der-session.md), bevor gebaut wird. Hier entsteht kein Produktcode: Ergebnis jedes Tickets ist ein klickbarer Entwurf mit den Entscheidungen des Nutzers, den die Bautickets als Vorlage nehmen.

## Wo wir stehen

Gelesen an `main` 5f8ed821fb und an den offenen Pull Requests im Fork.

- **Gebaut wird schon.** Pull Request 30 (sessions/105) und 40 (sessions/109) bauen den Session-Dienst. Beide sind offen; die Kriterien der Tickets sind noch nicht abgehakt.
- **Elf Bautickets verlangen einen Entwurf des UX Designers, bevor gebaut wird**: 111, 112, 114, 116, 117, 120, 121, 122, 123, 124 und agent-inbox/72. Nur 116 ist dafür geparkt. Die übrigen stehen auf „bereit für Agenten“ und könnten ohne Entwurf beginnen.
- **Zuerst gebraucht wird der neue Chat.** 110 hängt nur noch an 105, danach folgen 111 und 112.
- **Die Statuswörter sind entschieden.** Der Nutzer hat am 28. Dezember festgelegt: „bereit“ für ungelesen, „wartet“ für gelesen (remote-control/346). Glossar, ADR 0066 und 116 sagen noch etwas anderes.

## Maßnahme 1: Ein Status, ein Wort

Der Nutzer erkennt ohne Nachdenken, welcher Chat ihn braucht, wo etwas Neues liegt und was erledigt ist. Kommt zuerst, weil jeder weitere Entwurf diese Wörter zeigt.

| Ticket | Ergebnis | Liefert an |
| --- | --- | --- |
| [129](../issues/129-entwurf-statuswoerter-in-allen-ansichten.md) | Fünf Lagen in allen Ansichten, Lücken geklärt | 116, remote-control/346 |
| [130](../issues/130-statuswoerter-als-vorlage-fuer-glossar-und-tickets.md) | Ein Wortlaut für Glossar, ADR und Tickets | 116, remote-control/346 |

## Maßnahme 2: Ein neuer Chat, der nichts verliert

Der Nutzer schreibt los, findet Angefangenes wieder und weiß immer, ob seine Nachricht angekommen ist. Muss vor 111 und 112 fertig sein.

| Ticket | Ergebnis | Liefert an |
| --- | --- | --- |
| [131](../issues/131-entwurf-neuer-chat-bis-zum-ersten-senden.md) | Weg vom Klick bis zum ersten Senden | 110, 112 |
| [132](../issues/132-entwurf-senden-scheitert-oder-bleibt-unklar.md) | Abgelehnt und „unklar“ | 111 |
| [133](../issues/133-entwurf-agent-im-composer-waehlen.md) | Wahl des Agenten | 120 |

## Maßnahme 3: Erkennen, wer hier arbeitet

Der Nutzer sieht, woher ein Chat kommt, wer schreibt und wo Minimap nicht schützt, bevor er eingreift. Gebaut wird das später, die Entwürfe haben darum mehr Zeit.

| Ticket | Ergebnis | Liefert an |
| --- | --- | --- |
| [134](../issues/134-entwurf-zwischen-chat-und-terminal-wechseln.md) | Wechsel zwischen Chat und Terminal | 117 |
| [135](../issues/135-entwurf-fremde-sessions-zulassen-und-uebernehmen.md) | Fremde Programme zulassen, Session übernehmen | 123, 124 |
| [136](../issues/136-entwurf-herkunft-kinder-und-wer-gerade-schreibt.md) | Liste mit Herkunft, Kindern und Schreiber | 121, 122, agent-inbox/72 |
| [137](../issues/137-entwurf-cloud-auftrag-und-cloud-verweis-trennen.md) | Cloud-Auftrag und Cloud-Verweis | 114 |

## Reihenfolge

```mermaid
flowchart LR
  T129[129 Statuswörter] --> T130[130 Wortlaut]
  T129 --> T131[131 Neuer Chat]
  T131 --> T132[132 Unklar]
  T131 --> T133[133 Agent]
  T129 --> T134[134 Terminal]
  T129 --> T135[135 Fremde]
  T129 --> T136[136 Herkunft]
  T136 --> T137[137 Cloud]
```

Abzuarbeiten von 129 bis 137, ein Ticket nach dem anderen. Vor jedem Ticket gibt der Nutzer den Beginn frei. Nach jedem entscheidet er den Entwurf; danach meldet der UX Designer ihn mit Branch und Commit an Leitung und Product Manager.

## Was die Leitung entscheidet

- Die Bautickets sollten ihren Entwurf unter **Blocked by** führen, sonst nimmt ein Agent sie vorher: 111 durch 132, 112 durch 131, 116 und remote-control/346 durch 129, 117 durch 134, 120 durch 133, 121, 122 und agent-inbox/72 durch 136, 123 und 124 durch 135, 114 durch 137.
- Soll 120 nicht auf Maßnahme 2 warten, kann sein Kern ohne die Wahl im Composer beginnen: Ohne Wahl gilt immer `minimap`.

## Nicht dabei

Die Inbox als Post, neue Gestaltung am Handy, die Hauptnavigation und die Anordnung der Übersicht. Beobachtet, aber nicht belegt genug für ein Ticket: 14 Symbole ohne Beschriftung in der eingeklappten Navigation; „Kosten“, „Autopilot“ und „Harness-Details“ gleich groß über den Sessions; eine leere Inbox, die nicht sagt, wofür sie da ist. Gesehen am 28. Dezember in der Browserfassung mit Beispieldaten.
