---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 8def87ec13: zwei kleine P2 bei 382, 445 und Rechte frei; Umzugsprobe folgt
zeit: 2026-12-29T19:22:26.438Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

**8def87ec13: nicht frei, zwei kleine P2, kein P1.** Kein lebender Chat verloren, kein gelöschter kam zurück (60 Zufallsläufe mit dd7ac0669f, 149 Löschungen). 445 und die Rechte sind frei. Die Umzugsprobe mit Beta 9 läuft noch; bitte mit dem Push auf ihr Ergebnis warten.

**P2-1:** tests/unit/main/app/profile-migration.platform.test.ts:218 ist rot, weil load seit b8d9492794 zusätzlich times liefert. times im Vergleich gezielt ausnehmen, den Rest streng lassen.
**P2-2:** src/main/ports/interaction-store.ts:122: Ein nie geschlossener Bericht eines gelöschten Chats bleibt mit der Vorgabe "session" für immer, zugesagt sind höchstens 30 Tage. settled auch bei isDeleted; Test mit der Vorgabe.

**P3 in denselben Push:**
1. chat-history.ts, sweep: Reste von Chats, die schon dd7ac0669f löschte, bleiben liegen (Verknüpfung, Text der Weckung). gone einmalig wieder in leaving aufnehmen. Betrifft den Nutzer, falls er seit dem Umzug etwas löschte.
2. session-remains.ts:72, :109: Eine kaputte chat-wakes.json, Nachrichten-, Verknüpfungs- oder Board-Datei hält den Vermerk für immer offen. Wie bei den alten Dateien lösen.
3. native-chat.ts:74, Rückfrage und ADR 0067: Es fehlen Berichte (bis 30 Tage), Kosten, Studio, die Kopien vor einem Update (app-dienst-chats.mjs, bis zu drei, enthalten den Chat noch) und beiseitegelegte kaputte Dateien. "Es gibt keine Kopie im Archiv" verspricht zu viel. Kurz und in Klartext.
4. chat-list.ts:123: Bei kaputter chat-list.json sind Favoriten, Gelesen, Gruppen und Reihenfolge leer, obwohl die vier alten Dateien da sind, und niemand erfährt es. Hinweis zeigen, alte Dateien nehmen.
5. inbox-journal.ts:109: Alte Entwürfe <uuid>.tmp von dd7ac0669f bleiben liegen, mit dem ganzen Archiv darin.
6. claude-native/output.ts:153: Liegt ein gültiges Ergebnis vor und endet nur der Prozess nicht, das Ergebnis gelten lassen statt "antwortete zu lange nicht" (auch vom Architekten).
7. 24-Stunden-Grenze (harness-runtime.ts:6) im Ticket 445 und in quiet.ts nennen.
8. chat-history.ts:232-245: Eine Kennung erst wieder annehmen, wenn ihr Rest weg ist.
9. Die drei P3 des Architekten (restore über mehrere Projekte, Ollama abgeschaltet).

**Nur ins Ticket:** Nach dem Rückweg geänderte Favoriten und Reihenfolge übernimmt 382 später nicht. Regeltest: umbenannter Import (import * as files) bleibt unbemerkt.

**Beim Nutzer** bitte erst einspielen, wenn die Nachprüfung durch und die CI grün ist, wieder mit frischer Sicherung und seinem Ja. ADR 0067 lege ich ihm nach der Behebung in Klartext vor.
