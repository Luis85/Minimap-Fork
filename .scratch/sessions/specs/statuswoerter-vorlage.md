# Vorlage: Statuswörter für Glossar, ADR 0066 und Tickets

**Textvorschlag des UX Designers zu sessions/130, 1. Januar 2027.** Gelesen an `main` 5f8ed821fb. Leitung und Architekt übernehmen ihn; diese Datei ändert nichts an den genannten Dokumenten. Die Wörter hat der Nutzer am 28. Dezember 2026 festgelegt (remote-control/346), die vier Regeln unten am 1. Januar 2027 am [Entwurf](../prototype/chat-status/README.md) (sessions/129).

## Entschieden

1. Ein unklarer Chat zählt unter „braucht dich“; am Chat steht „unklar“.
2. Im Terminal gilt dieselbe Regel wie im Chat: „bereit“, bis der Nutzer das Ende in Minimap gesehen hat. Eine fremde Session, die Minimap nur liest, ist nie „bereit“.
3. „Wartet“ heißt am Chat nur noch: fertig und gelesen. Erlaubnis und Eingabe heißen „fragt nach deiner Erlaubnis“ und „fragt nach deiner Eingabe“.
4. Der Knopf „Beendet“ entfällt. Gelesene Chats ohne Aktivität in den letzten sieben Tagen stehen als „n ältere“ zusammen. Das Archiv bleibt.

## Kern und Oberfläche

Der Kern behält die Wörter aus ADR 0066, weil „wartet“ in der Oberfläche etwas anderes heißt. „Gelesen“ ist eine Angabe des Nutzers neben der Session, gilt für alle Geräte und löst kein Ereignis aus.

| Im Kern | Dazu | Deutsch | Englisch |
| --- | --- | --- | --- |
| wartet (Frage oder Freigabe offen) | | braucht dich | needs you |
| unklar | | unklar | unclear |
| ruht | ungelesen | bereit | ready |
| arbeitet | | läuft | running |
| ruht | gelesen | wartet | waiting |

## Wortlaut je Datei

### `GLOSSARY.md`, Status

**Heute:** vier Wörter, *braucht dich*, *frei*, *läuft* und *beendet*; Englisch meidet „waiting“.

**Neu:**

> Was ein Chat gerade tut, aus deiner Sicht. Es gibt genau fünf: *braucht dich* (er kann ohne dich nicht weiter, etwa wegen einer Erlaubnis oder Frage), *unklar* (Minimap weiß nicht, ob deine Nachricht ankam; zählt unter *braucht dich*), *bereit* (er ist fertig, und du hast die Antwort noch nicht gelesen), *läuft* (er arbeitet, du musst nichts tun) und *wartet* (er ist fertig, und du hast die Antwort gelesen). Gelesen ist eine Antwort, sobald ihr Ende in Minimap zu sehen war, auf welchem Gerät auch immer. Eine *fremde Session* ist nie *bereit*. *Beendet* heißt nur ein Terminal ohne Agenten. Der Status ist unabhängig vom Ort. Der Kern sagt *arbeitet*, *wartet* (auf dich) und *ruht*, siehe ADR 0066.
> _Avoid_: frei, ruht und arbeitet (in der Oberfläche), wartet auf dich, idle, busy
> _English_: Status: *needs you*, *unclear*, *ready*, *running*, *waiting*. _Not_: idle, busy, free

### `GLOSSARY.md`, Chat

**Heute:** „Er arbeitet, wartet auf den Nutzer oder ruht; er endet nie von selbst …“

**Neu:** „Was er gerade tut, sagt sein **Status**. Er endet nie von selbst, nur der Nutzer archiviert oder löscht ihn.“ Der Rest bleibt.

### `GLOSSARY.md`, Ort

**Heute:** „… im Hintergrund oder nirgends (beendet).“ **Neu:** „… im Hintergrund oder nirgends (kein Programm läuft).“

### `GLOSSARY.md`, Fortsetzen

**Heute:** „Eine beendete Session weiterführen.“

**Neu:** „Eine Session weiterführen, deren Programm nicht mehr läuft.“ Der Rest bleibt, auch das Englische. Ob ein Chat dafür noch einen eigenen Knopf braucht oder die nächste Nachricht genügt, klärt sessions/131.

### `GLOSSARY.md`, Beenden

**Heute:** „Eine laufende Session aufhören lassen. Ihre Unterhaltung bleibt erhalten und kann fortgesetzt werden.“

**Neu, falls der Nutzer „Anhalten“ annimmt (siehe Offen):**

> **Anhalten**: Einen laufenden Chat aufhören lassen. Das Gespräch bleibt, und du kannst weiterschreiben.
> _Avoid_: Beenden, Stoppen, Kill, Schließen (für einen Chat)
> _English_: Stop. _Not_: End, Kill, Close
>
> **Beenden**: Ein Terminal ohne Agenten schließen.
> _English_: End

### `PRODUCT.md`, Terminology

**Heute:** “(Umgebung/folder, Session, Subagent, Status with exactly four words: needs you, ready, running, ended)”

**Neu:** “(Umgebung/folder, Chat, Subagent, Status with exactly five words: needs you, unclear, ready, running, waiting)”. Die Fassung in Pull Request 41 enthält dieselbe alte Zeile.

### `DESIGN.md`

Drei Zeilen nennen die vier alten Zustände: „The Colour Is State Rule“, „The Word Beside the Colour Rule“ und „Do keep colour for state“. Neu überall: amber *needs you* and *unclear*, blue *running*, green *ready* (an answer you have not read), gray *waiting*. Dieselbe Stelle steht in `.impeccable/design-full.md`, falls dort geführt.

### `docs/adr/0066-zielbild-der-session.md`, Nachtrag

> **Nachtrag, 1. Januar 2027: Wörter der Oberfläche.** Der Nutzer hat am 28. Dezember 2026 festgelegt, dass eine fertige Session „bereit“ heißt, solange die Antwort ungelesen ist, und danach „wartet“. Die Oberfläche zeigt darum fünf Wörter: braucht dich, unklar, bereit, läuft, wartet. „Arbeitet“, „wartet“ und „ruht“ bleiben die Zustände im Kern und erscheinen nicht in der Oberfläche. „Gelesen“ gehört dem Nutzer, liegt neben der Session und ändert ihren Eintrag nicht; Agenten sehen nur „ruht“. Ein Chat heißt nie „beendet“.

Dazu gehört je ein Verweis an E365 und E374 in `zielarchitektur.md`; die Nummer der neuen Entscheidung vergibt der Architekt.

### `src/shared/i18n`, für die Bautickets

| Stelle | Heute | Deutsch | Englisch |
| --- | --- | --- | --- |
| `status.waitingFor`, Erlaubnis | wartet auf deine Erlaubnis | fragt nach deiner Erlaubnis | asks for your permission |
| `status.waitingFor`, Eingabe | wartet auf deine Eingabe | fragt nach deiner Eingabe | asks for your input |
| `remote-pulls.chatWaits` | Chat wartet auf deine Antwort | Chat braucht deine Antwort | Chat needs your answer |
| `remote-questions` | Der Agent wartet auf dich | Der Agent braucht dich | The agent needs you |
| Tooltip „bereit“ | frei: fertig, wartet auf … | bereit: fertig, du hast die Antwort noch nicht gelesen | ready: finished, you have not read the answer yet |
| Tooltip „wartet“ | – | wartet: fertig und gelesen, schreib weiter, wann du willst | waiting: finished and read, continue whenever you like |
| Tooltip „unklar“ | – | unklar: Minimap weiß nicht, ob deine Nachricht ankam | unclear: Minimap does not know whether your message arrived |
| `sidebar.ended` | n beendet | 1 älterer, n ältere | n older |

Unverändert: „Arbeitet“ in der Zeile unter einem laufenden Chat am Handy sagt, was gerade geschieht, und ist kein Status. Autopilot, Workflow, Aufträge der Inbox und Nachrichten in der Schlange behalten „wartet“.

## Wer baut was

Vorschlag, damit nichts doppelt entsteht:

- **remote-control/346 baut die Anzeige „bereit“ und „wartet“** am Rechner und am Handy, dazu die neuen Texte oben und den Gelesen-Stand für Terminals, der heute fehlt. Es braucht dafür weder 115 noch den Session-Dienst: Beides sind Anzeigen für `free`. Bis 116 gebaut ist, gibt es dort noch „beendet“.
- **sessions/116 baut das Ende von „beendet“** und hängt weiter an 115: Chats enden nicht mehr, „unklar“ zählt unter „braucht dich“, der Knopf weicht „n ältere“, gespeicherte Filter ziehen um. Neuer Titel: „Ein Chat heißt nicht mehr ‚beendet‘“. Die Wörter „arbeitet“, „wartet“, „ruht“ verschwinden aus Titel, Beschreibung und Kriterien.
- Glossar, `PRODUCT.md` und `DESIGN.md` ändern sich mit dem Ticket, das die Anzeige ändert. Der Nachtrag am ADR kann sofort kommen.

## Offene Entwürfe mit alten Wörtern

Gesucht in den offenen Pull Requests des Forks am 1. Januar 2027.

- **28, Projektstart am Handy:** „Wartet auf dich“ und „Ruht“ als Status in `projektstart/bildschirm.md`, `anwendungsfaelle.md` (F14, F41), `ereignisse.md` und `orchestrator.md`. Wird „Braucht dich“ und je nach Gelesen-Stand „Bereit“ oder „Wartet“.
- **13 und 14, Delivery System:** „arbeitet“, „ruht“ und „wartet auf dich“ für Rollen einer Factory, nicht für Chats. Kein Fehler; stehen beide später auf einer Seite, sollten sie gleich klingen.
- **41:** nur die alte Zeile in `PRODUCT.md`.

Andere Pull Requests im Hauptprojekt sind nicht durchsucht.

## Offen

**Wie heißt der Knopf, der einen laufenden Chat aufhören lässt?** Heute „Beenden“. Empfehlung: „Anhalten“, weil der Chat danach nicht beendet ist. Dagegen spricht ein weiteres neues Wort; „Unterbrechen“ für einen einzelnen Auftrag gibt es schon. Entscheidet der Nutzer.
