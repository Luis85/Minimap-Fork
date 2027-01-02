# Factories in Remote Control

Ziel des Nutzers vom 1. Januar 2027, das nächste Produktziel im Fork. Der Ablauf einer Factory steht in [docs/factory-ablauf.md](../../../docs/factory-ablauf.md); dieser Plan macht ihn in Minimap bedienbar.

## Problem

Unsere Factories laufen heute über Chats, einen Git-Branch und Listen in Dateien. Wer unterwegs ist, sieht nicht, was als Nächstes gebaut wird, kann kein Ticket schreiben und die Reihenfolge einzelner Tickets nicht ändern.

## Ziel

Ich gebe am Handy ein Anliegen ein, sehe das Ticket dazu, schiebe es nach oben, und der nächste freie Umsetzer baut es. Entwurf, Umsetzung und Freigabe verfolge und entscheide ich am selben Ort.

**Fertig, wenn** (Annahme, vom Nutzer zu bestätigen): Ein Anliegen kommt ohne Rechner vom Handy bis zur Freigabe, einmal in einem Projekt mit GitHub und einmal in einem Ordner ohne Git.

## Anforderungen

Quelle aller Anforderungen: der Nutzer, 1. Januar 2027. Stand gelesen auf `main` `5f8ed821fb`, nichts davon ausprobiert.

| ID | Der Nutzer kann am Handy … | Geht heute | Fehlt |
| --- | --- | --- | --- |
| A1 | Konten verwalten, soweit es geht | Kontingent des Chat-Kontos sehen | Liste, Prüfung, Wahl beim Start; Anmelden klärt mehrere-konten/28 |
| A2 | Agenten verwalten | lesen, anlegen, ändern, freigeben | agents-actors-and-personas/75, 77 |
| A3 | mit Agenten arbeiten | Chat, Fragen, Freigaben, Inbox | 430, 518 bis 526 |
| A4 | Agenten miteinander arbeiten lassen | Post zwischen Sessions, Ziele gibt der Rechner frei | 253, agents-actors-and-personas/84 |
| A5 | Agenten mit Minimap arbeiten lassen | Board, Sessions, Workflows, Ereignisse als Operationen | agenten-zugriff/79 und die knappe Katalogsuche (Fork #45), always-on-agents/32, 33 |
| A6 | Aufgaben planen, ordnen, verwalten, umsetzen lassen | Epics und ihre Features ordnen, Ideen zu Tickets machen | Lieferstand sehen und ordnen (314, workflow-board/101), Tickets schreiben (560), Autopilot schalten |
| A7 | Entwurf, Umsetzung und Freigabe über Pull Requests führen | lesen, Checks sehen, Entwurf anlegen, an den Autopiloten geben | Merge (322), Freigabe des Entwurfs als Schritt |
| A8 | alles lokal und ohne Git tun | Tickets liegen in Dateien | Ersatz für den Pull Request, getrennte Arbeit (worktree-management/14), Autopilot |
| A9 | – (die Lösung folgt [12-Factor](../../../docs/twelve-factor.md)) | architecture/119 und 120 gebaut | architecture/121, 122; Dauerbetrieb 510, 366 |
| A10 | den Umsetzer selbst ziehen lassen, immer von oben | Der Autopilot folgt Epic, Feature, dann der kleinsten Ticketnummer | Eine Folge einzelner Tickets (workflow-board/101) |

## Offene Entscheidungen

| Nr. | Frage | Empfehlung | Hält auf |
| --- | --- | --- | --- |
| F1 | Darf der Nutzer am Handy auch den Autopiloten schalten und ein Konto wählen? Das Mergen ist entschieden, siehe unten | Ja, je Recht einzeln am Rechner freizugeben, anfangs aus (ADR 0053). Agenten weiterhin nie. Anmelden eines Kontos bleibt am Rechner, bis mehrere-konten/28 geklärt ist | A1, A6 |
| F2 | Bleibt Git Pflicht für Agentenaufträge (ADR 0024)? | Nein für Ordner ohne Git. Dort arbeitet höchstens ein schreibender Umsetzer zugleich, bis es getrennte Kopien gibt | A8 |
| F3 | Was ersetzt ohne Git den Pull Request? | Die lokale Akte unter `.minimap/pull-requests/` ohne Branch, wie im Plan [Backlog](backlog.md) | A7, A8 |
| F4 | Delegiert der Hauptchat (#28) oder zieht der Umsetzer selbst? | Der Umsetzer zieht. Der Hauptchat ist die Inbox: Er nimmt an, schreibt Tickets und berichtet | A6, A10 |

Entschieden am 1. Januar 2027: Freigeben und Mergen am Handy braucht ein eigenes Recht je Gerät, anfangs aus und nur am Rechner einzuschalten (remote-control/563, 322; Fork #52). GitHub ist ein Zusatz: Alles, was im Ablauf entsteht, liegt zuerst lokal. Die Folge der Tickets liegt in einer eigenen Datei (workflow-board/101). „Ordnen“ teilt sie auf Klick, mit Commit und Push nur dieser Datei, nie von selbst (workflow-board/102).

## Reihenfolge

Geordnet werden nur Tickets, nie zusätzlich Pull Requests. Ein Paket ist eine benannte Gruppe eng zusammenhängender Tickets für genau eine Factory; sein Platz ist der seines obersten Tickets. Der Pull Request ist die Lieferung, nicht die Übergabe.

Zuerst der Kern des Ablaufs, dann die Ränder. Ein Ticket kommt in die Auftragsliste, sobald es umsetzbar ist.

1. **Finden:** agenten-zugriff/79 und die knappe Katalogsuche (remote-control/460, mit Fork #15 agent-experience/03). Gebaut in Fork #45, in Prüfung.
2. **Ordnen:** workflow-board/101, die Folge einzelner Tickets im Kern. Ablage mit dem Solution Architekten geklärt, baubar.
3. **Sehen und ordnen am Handy:** 314 mit „Als Nächstes“. Nützt sofort, auch wenn Tickets noch am Rechner entstehen.
4. **Eingeben:** 560, Tickets am Handy schreiben. Ein gemeinsamer Entwurf von UX mit 314, getrennt gebaut.
5. **Ziehen und schalten:** always-on-agents/32, 34 und ihr Teil am Handy. Nach F1, in Dateien von Codex.
6. **Freigeben:** 322 und die Freigabe des Entwurfs. Nach F1.
7. **Ohne Git:** lokale Akte und getrennte Kopien. Nach F2 und F3.
8. **Team:** delivery-system/14 bis 18 (Fork #14) zeigen Rollen, Fortschritt und Pause. Setzt auf 2 bis 5 auf.
9. **Konten und Agenten:** mehrere-konten/28, dann Liste und Wahl; agents-actors-and-personas/75, 77.

Den Dauerbetrieb (510, 366) braucht die Factory am Handy ebenfalls; wer ihn baut, klärt die Integration.

Die Factory selbst, ihre Einrichtung, Subfactories und Übergaben plant das Delivery System (delivery-system/37 bis 46, Branch `delivery-system/s-work-backlog-factory`). Dieser Plan behält, was am Handy geschieht: Tickets sehen, ordnen, schreiben, schalten und freigeben.

## Grenzen

- `src/main/sessions/`, `src/main/terminal/`, `src/main/autopilot/`, `src/main/app/` und `src/main/agents/` ändert gerade Codex (#30, #34, #39, #40). Tickets dort erst nach Absprache.
- Erreichbar bleibt Minimap nur im lokalen Netz (ADR 0053).
- Minimap wechselt nie selbst das Konto (ADR 0037).
- Cloud-Sessions in einem anderen Konto lesen, beantworten oder beenden sagt Minimap nicht zu. Der Solution Architekt fand dafür am 2. Januar 2027 keinen belastbaren Nachweis; live bei den Anbietern geprüft ist es nicht. Der erste Schnitt geht über den gemeinsamen Kanal: Jede Factory arbeitet in ihrem eigenen Konto, und Minimap zeigt ihre Fragen, Antworten und Lieferungen. Die Alternative ist ein gekoppelter eigener Rechner als Worker.

## Gates

| Gate | Urteil | Nächster Nachweis |
| --- | --- | --- |
| G1 | offen | Der Nutzer bestätigt „Fertig, wenn“ |
| G3 | offen | F1 bis F4 entschieden |
| G4 | offen | Clickdummy zu 560 und 314 |
| G5 | Ablage geklärt, sonst offen | Prüfung der Rechte aus F1 |
