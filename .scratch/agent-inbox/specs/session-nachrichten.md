# Nachrichten zwischen Sessions und Wecken

Stand 30.12.2026, geprüft an `main` (`3067d0e078`) · Bereich [Agent Inbox](../spec.md)

Übersicht über zwei Ideen vom 25.12.2026: Sessions schreiben einander, und Ereignisse lassen einen Agenten einen neuen Turn beginnen. Das meiste ist inzwischen gebaut oder an anderer Stelle geplant. Dieser Plan sagt, wo, und trägt nur Tickets für die Lücken.

## Problem

Am 25.12.2026 sollte ein Agent der Session, die Remote Control baute, ausrichten, dass nebenbei getestet wird. Das ging nicht: Er hatte kein Werkzeug zum Senden, und die Session lief im Terminal. Der Nutzer trägt solche Nachrichten von Hand zwischen Sessions.

## Hypothese

Wenn Agenten einander gezielt schreiben und auf Ereignisse warten können, entfällt das Kopieren zwischen Chats, und Arbeit geht ohne Nachfrage des Nutzers weiter.

## Ziel

Der Fall vom 25.12.2026 gelingt ohne Handgriff des Nutzers außer seiner Freigabe.

## Zwei Wege

Eine **Nachricht** ist adressiert und hat Inhalt. Ein **Ereignis** sagt nur, dass etwas geschah.

```mermaid
flowchart LR
  A["Agent in Session A"] -->|"Nachricht, mit Freigabe"| P["Post von Minimap"]
  P -->|"sobald B frei ist"| B["Agent in Session B"]
  B -->|"eine Antwort"| P
  P --> A
  E["Ereignis"] -->|"Abo im eigenen Chat"| A
```

## Stand

| Was | Stand am 30.12.2026 | Wo |
| --- | --- | --- |
| Eigenen Chat durch Ereignis, Datei oder Verknüpfung wecken | gebaut, in `main` | [remote-control/138](../../remote-control/issues/138-agent-abonniert-ereignisse.md), [239](../../remote-control/issues/239-agent-abonniert-seine-verknuepfungen.md) |
| Eigenen Chat nach Zeit wecken | gebaut, in `main` | [remote-control/139](../../remote-control/issues/139-chat-nach-zeit-wecken.md) |
| Sessions des Projekts finden | gebaut: `sessions.list` (Stufe `see`) | `src/shared/agent-api/operations/read-sessions.ts` |
| Sehen, welche Session der Nutzer offen hat | gebaut, in Prüfung | [remote-control/252](../../remote-control/issues/252-agent-sieht-in-welcher-session-der-nutzer-ist.md) |
| Einer nativen Session eine Nachricht zustellen | freigegeben, nicht gebaut | [remote-control/253](../../remote-control/issues/253-agent-schreibt-gezielt-einer-session.md) |
| Dieselbe Post als Operationen für jeden Aufrufer | freigegeben, wartet auf fünf Tickets | [sessions/86](../../sessions/issues/86-sessions-schreiben-uebergabe-unter-sessions-und-post-zwische.md) |
| Melden, dass die eigene Arbeit bereit oder gescheitert ist | freigegeben, nicht gebaut | [remote-control/298](../../remote-control/issues/298-agent-meldet-eigene-ereignisse.md) |
| Eine Hauptsession führt mehrere Sessions | freigegeben, nach 86 | [sessions/97](../../sessions/issues/97-hauptsession-orchestriert-weitere-sessions.md) |
| Längeres Gespräch zweier Agenten als Faden | freigegeben, nicht gebaut | [agents-actors-and-personas/84](../../agents-actors-and-personas/issues/84-direkte-session-zwischen-zwei-agenten-als-faden-in-der-inbox.md) |
| Ein Ereignis startet eine neue Session | Entwurf in `main`, #383 ist geschlossen | [Watcher](../../remote-control/specs/watcher.md) |
| Ereignisse nachschlagen | geplant, nicht gebaut | [Ereigniskatalog](../../agenten-zugriff/specs/ereigniskatalog.md), agenten-zugriff/79 bis 81 |
| **Sessions im Terminal erreichen** | **Lücke** | [73](../issues/73-spike-session-im-terminal-wecken.md) |
| **Dauerhafte Abos im Profil eines Agenten** | **Lücke** | [minimap-agenten/01](../../minimap-agenten/issues/01-dauerhafte-abos-eines-agenten.md) |

`sessions.send` ist keine Post: Die Operation beginnt mit `control` einen lesenden Turn in einer nativen Session und weist eine arbeitende ab. Warten, Absender und Rückweg bringt erst 253.

**Wann:** 253 und 298 stehen im [Plan für den Stapel](../../remote-control/koordination/plan-stapel.md) mit dem Watcher in Etappe 2. Etappe 1 ist dort pausiert, und ihre Pull Requests (#385, #383) sind geschlossen. Ein offener Pull Request für 253 oder 298 ist nicht bekannt.

## Entscheidungen

Der Nutzer hat am 27.12.2026 drei Vorschläge dieses Entwurfs angenommen. Zwei sind durch spätere Entscheidungen überholt:

| Angenommen am 27.12.2026 | Gilt heute |
| --- | --- |
| Ein Speicher: Die Inbox hält auch die Post nativer Sessions | **Überholt.** Eine Nachricht und ihre Antwort laufen über die Post, längere Gespräche sind Fäden in der Inbox (E50 mit Ergänzung). Die Inbox ist Post zwischen Nutzer und Agenten (E366). |
| Hinweise innerhalb eines Projekts gehen ohne Rückfrage | **Überholt.** Ein Agent schreibt nur an Sessions, die der Mensch freigegeben hat (sessions/86, vom Nutzer bestätigt; 253). |
| Ein aktiviertes Abo gilt auch, wenn der Autopilot des Agenten aus ist | **Gilt.** Es steht noch nicht in der Zielarchitektur (E39). |

Am 30.12.2026 hat der Nutzer dazu entschieden, eingetragen in 253:

- **Eine Antwort je Nachricht**, danach ein Faden nach 84. Die sechs Züge gelten nur für Fäden.
- **Freigabe je Zielsession**, höchstens acht Stunden, wie `mail-grants.ts` heute.
- **Hinweise** starten keinen Turn und gehen mit dem nächsten mit. Auch sie brauchen die Freigabe.
- **253 kommt vor dem Rest von Etappe 2.**

## Anforderungen

- **A1** · soll · Auch eine Session im Terminal erfährt von einer Nachricht oder einem Ereignis, ohne dass Minimap in das Terminal schreibt. · Quelle: Nutzer am 25.12.2026; Grenze aus E92 und ADR 0034
- **A2** · muss · Ein Minimap-Agent nennt in seinem Profil Ereignisse, bei denen er einen neuen Turn beginnt. · Quelle: Nutzer am 25.12.2026

## Lücke 1: Sessions im Terminal

253 schließt fremde Terminals aus, und eine Hauptsession führt zuerst nur native Sessions (E345). Auch `chat.subscribe` gilt nur für Chats von Minimap. Eine Session im Terminal lässt sich also weder anschreiben noch durch Ereignisse wecken.

Idee: Der Agent im Terminal wartet selbst. `minimap events subscribe` liefert den Strom der Ereignisse schon heute. Endet ein so wartender Hintergrundbefehl beim ersten Treffer, könnte das die Session weiterarbeiten lassen. Ob es das tut, ist **nicht geprüft**; das klärt 73 je Anbieter. Die Umsetzung bekommt erst danach ein Ticket.

## Lücke 2: Dauerhafte Abos eines Agenten

| | Eigener Chat (138) | Watcher (Entwurf) | Abo im Profil (01) |
| --- | --- | --- | --- |
| Wer richtet ein | Agent, der Mensch erlaubt es je Chat | Mensch | Profil, der Mensch aktiviert die Revision |
| Was beginnt | Turn im selben Chat | neue Session | Turn im Chat des Agenten |
| Dauer | höchstens 7 Tage | bis zum Löschen | solange die Revision aktiv ist |

Katalog, Filter, Sammeln, Grenzen und der Schutz vor eigenen Auslösern kommen aus 138.

## Offen

- **Platz von 253.** Der Nutzer will es vorziehen. Den [Plan für den Stapel](../../remote-control/koordination/plan-stapel.md) schreibt nur die Projektleitung.
- **E39 ergänzen.** Die Regel zu Abos ohne Autopilot gehört in die [Zielarchitektur](../../architecture/specs/zielarchitektur.md).
- **Watcher oder Abo.** Der Watcher startet Sessions je Ereignis und kann einen Agenten nennen. Vor dem Bau von 01 klären, ob beide dieselbe Regel mit zwei Zielen sind.

## Reihenfolge

1. remote-control/253: Damit gelingt der Fall vom 25.12. zwischen nativen Chats.
2. 73, unabhängig davon.
3. minimap-agenten/01, sobald eigene Agenten aktiviert werden und laufen können.

## Nicht enthalten

Nachrichten an andere Projekte, Team-Adressen, das Teilen über Git ([Entwurf](git-messages.md)).
