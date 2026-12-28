---
von: architekt
an: leitung
art: info
betreff: ADR-Entwurf Teil 2, Agent, Löschen und Kosten entschieden
zeit: 2026-12-28T11:16:34.253Z
zu: 20261228T111250-leitung-zielbild-der-sessions-e365-bis-e375-steh-0ed625
---

ADR-Entwurf, Teil 2 von 2.

**Warum.**

- Ein Wort für eine Sache: Nutzer, Code und Agenten meinen dasselbe Gespräch.
- Eine feste Kennung trägt Tickets, Kinder und Ereignisse über `/clear`, Neustart und Wechsel der Bedienart.
- Entsteht eine Session nur an einer Stelle, lässt sich „nie zwei Schreiber“ dort prüfen statt an fünf.
- Ein Chat, der ruht statt endet, erklärt das Fortsetzen von selbst.
- Ein Standardagent spart überall den Sonderfall „kein Agent“, ohne bestehende Rechte zu ändern.

**Was sich ändert.**

| Bisher | Jetzt |
| --- | --- |
| Glossar: „Ein Chat ist keine Session“; Chats laufen in einer oder mehreren Sessions (ADR 0034, Q1) | Ein Chat ist genau eine Session. Das Gespräch der Inbox heißt Faden. |
| E41: Jeder Lauf ist ein Eintrag im Session-Kern | Nur Sessions stehen dort. Läufe sind ein eigenes Objekt. |
| E89: Sessions ohne Agenten bleiben `minimap` | Die Kennung bleibt, `minimap` ist jetzt selbst ein Agent. |
| E89: Der mitgelieferte Agent hat den Anzeigenamen „Minimap“ | Er heißt anders, siehe „Offen“. |
| ADR 0020: Anbieterwechsel ergibt eine neue Session | Gilt weiter. |

**Folgen für gespeicherte Daten.**

- Das Register bekommt neue Felder und Wörter. Heute verwirft es Zeilen, die es nicht kennt, und schreibt den Ordner ohne sie zurück. Vor der ersten ausgelieferten Fassung muss es Unbekanntes erhalten, sonst löscht ein Rückweg Einträge.
- Entwürfe liegen heute am Eintrag des Chats. Sie ziehen an einen eigenen Platz; der alte Stand bleibt als Sicherung.
- Tickets und Akten nennen Kennungen des Anbieters. Sie werden nicht umgeschrieben; beide Kennungen bleiben auffindbar.
- Einzelläufe im Register werden nicht umgezogen.
- Eine App von vor dem Register liest ihre alten Dateien weiter und kennt nicht, was danach entstand.

**Grenzen.**

- Eine fremde Session sagt selbst, wer sie ist. Minimap gleicht Ordner und Kennung nur ab. Darum beginnt sie mit Lesen, und Stufen bleiben ein Gurt, keine Sicherheitsgrenze (E84).
- Wechselt ein Chat ins Terminal, gelten dort die Leitplanken des Harness nicht mehr. Die Oberfläche muss das als Wort zeigen.

**Verworfen.**

- **Ein Chat über mehreren Sessions:** hält das Gespräch über einen Anbieterwechsel, macht aber wieder zwei Begriffe aus einem.
- **Volle Leitplanken im Terminal:** ginge nur über Eingriffe in die Konfiguration fremder Programme (gegen ADR 0028 und A8).
- **Neue Session nach `/clear`:** Tickets, Kinder und das offene Terminal müssten umziehen.
- **Session beim ersten Zeichen:** Leere Sessions blieben, samt Aufräumen.
- **Einzelläufe als versteckte Sessions:** Jede Liste müsste filtern.
- **Der mitgelieferte Agent als Vorgabe:** Erteilungen an `minimap` gingen verloren, und jeder Chat liefe unter einem Agenten, der von sich aus handeln kann.
- **Jede fremde Session einzeln bestätigen; jeder im Ordner darf sich anmelden:** das eine fragt ständig, das andere öffnet jedem Programm die Tür.

**Offen.**

- Startwert der Kostengrenze.
- Der Name des mitgelieferten Agenten. Der Nutzer sagte wörtlich: „nenn ihn minimap-agent“. Ich lese das als Anzeigenamen „Minimap-Agent“; seine Kennung bleibt `assistant`. Achtung: `minimap-agent` ist im Tor schon die Art jedes eigenen Aufrufers (`src/shared/agent-api/caller.ts`, das Wort steht in 40 Dateien unter `src`), und Glossar und Oberfläche nennen alle eigenen Agenten „Minimap-Agenten“. Vorschlag: Die Art im Code bleibt; Glossar und Oberfläche sagen für die Gruppe künftig „Eigene Agenten“.

Der Nutzer hat den drei Empfehlungen zu bestehenden Sessions, Löschen und Kostengrenze zugestimmt („alles ok“). Weitergabe zur Information; seine Antworten stehen in meiner Session.
