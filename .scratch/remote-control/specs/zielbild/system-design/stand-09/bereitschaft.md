# Agentenzentrierte Chats · Umsetzungscheck 525

[Plan](implementierungsplan.md) · [Ticket 525](../../../../issues/525-abgleich.md) · [Prüfwege](abnahme.md)

**Ergebnis für [61919af35c](https://github.com/MichaelKayos/Minimap/tree/61919af35c4e608e2f6432f796dc6d7093292ae4)** · Die Ansichten sind als Prototyp prüfbar. Die vorhandenen Listen erlauben noch keine verlässliche Zustellung aus der Agentenübersicht. Eine Freigabe der integrierten Gruppenfunktion steht aus.

## Entscheidungsmatrix

| Vorhandene Vorgabe | Befund | Ziel aus Stand 09 und nächster Nachweis |
| --- | --- | --- |
| [#395](https://github.com/MichaelKayos/Minimap/pull/395), 268, 282 | Der Merge-Commit `cbc47ba189` ist in main enthalten. 268 und 282 stehen in der Triage. Der Profilzugriff liefert projektbezogene Agenten. Die mobile Session-Zeile enthält keinen stabilen Bezug auf diese Profile. | 526 ordnet Ziele über stabile Kennungen zu. 518 nutzt das Bild oder einen Ersatz. Test mit zwei gleichnamigen Agenten und einem umbenannten Profil. |
| 29 · ein Hauptchat je Projekt | Ein Agentenwechsel darf einen vorhandenen Projektchat weder umbenennen noch still übernehmen. | 526 und 519 führen die Zuordnung je Projekt und Agent. Uneindeutige Altbestände im Baum belassen. Migration und gleichzeitiger Erstkontakt müssen noch geprüft werden. |
| 325, 332 · Umschalter und Gruppen | 325 steht in der Prüfspalte. PullFilters nutzt FilterChip im ersten Platz. 332 wartet auf 268 und 325 und sieht aufklappbare Gruppen mit eindeutiger Zuordnung vor. | 518 verwendet den vorhandenen Umschalter und öffnet beim Tipp die Agentenansicht aus 519. Teilnahmen sind zusätzliche Verweise auf denselben Verlauf. Einmal pro Kennung zählen. Wechsel und Rückweg am iPhone prüfen. |
| 333 · eigener Gruppeneintrag | Die Inbox-Zeile liefert Namen und Verlaufsvorschau. Der mobile Auftrag zum Senden hat genau eine Zieladresse. Nutzerseitig ist die Gruppe ein gemeinsames Gespräch. | 522 stellt einen Faden unter allen Beteiligten dar. Keine zusätzliche Gruppenzeile auf der obersten Ebene. Koordination und Mitgliedschaft brauchen explizite Kennungen. @all und Verbrauchsanzeige aus 333 getrennt abgleichen. |
| ADR 0066 · Ausführung | E365 und E366 trennen Chat und Inbox-Faden. Die offenen Sessions-Tickets 105, 106 und 126 betreffen Schreibhoheit, Start und Archiv. | Die bestehende Schnittstelle des Session-Dienstes nutzen. 520 startet erst beim Senden. 523 archiviert nur nach ausdrücklichem Abschluss durch den Menschen. Kein neuer Schreiber und kein automatisches Wiederholen nach unklarem Start. |

## Vorgeschlagener Nachrichtenweg

Die Pfeile beschreiben die Zielarchitektur. Der Gruppenvertrag bedarf noch der Architekturprüfung.

```mermaid
sequenceDiagram
    actor U as Mensch
    participant M as Handy
    participant K as Kern
    participant F as Inbox-Faden
    participant S as Session-Dienst
    U->>M: Nachricht senden
    M->>K: Projekt, Zielkennung, Auftragskennung, Text
    K->>K: Rechte, Ziel und bisherige Zustellung prüfen
    alt Direkt in Mias Hauptchat
        K->>S: Mias Hauptchat auflösen und einmal zustellen
        S-->>M: Bestätigung für Mias Verlauf
    else Gemeinsames Gespräch
        K->>F: Mitgliedschaft und Adressierung prüfen
        alt Ohne Erwähnung
            F->>S: Nur Noah als Koordinator beauftragen
        else Gezielte Ansprache von Mia
            F->>S: Nur Mia beauftragen
        end
        S-->>F: Beitrag mit tatsächlichem Absender
        F-->>M: Gemeinsamer Verlauf für berechtigte Leser
    end
```

Der Kern lehnt fehlende Rechte, unbekannte Empfänger und veraltete Ziele vor dem Auftrag ab. Bei unklarem Ausgang nach dem Senden wird der Stand über die Auftragskennung ermittelt. Es gibt keinen stillen zweiten Auftrag. Weder bloße Teilnahme noch ein verknüpftes Dokument löst einen weiteren Lauf aus.

## Fundstellen und offene Prüfung

- [Profile](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/main/device-sessions/agents.ts), [RemoteRow](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/remote/index.ts), [aktive Liste](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/remote/rows.ts), [Lesestatus](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/main/device-sessions/chat-reads.ts).
- [Inbox-Vertrag](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/inbox-view.ts), [mobiler Zugriff](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/remote/inbox.ts), [Umschalter](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/renderer/src/phone/components/pulls/PullFilters.vue), [Chatfilter](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/renderer/src/phone/components/sessions/ChatFilters.vue).
- Ausstehend sind der unabhängige Architekturabgleich und ein gemeinsamer iPhone-Durchlauf. Dabei die Schritte 01 bis 06 mit dem Umschalter aus 325, zwei Agentenprofilen und einem geteilten Faden prüfen. Anschließend die Unterschiede zu 332 und 333 festhalten. Browser-Emulation liefert keinen Gerätenachweis.
