---
stage: verify
---

# 580: Eine wartende Handy-Nachricht startet nach einer Titeländerung nicht doppelt

**What to build:** Hat das Handy eine Nachricht schon übergeben und ist ihr Ausgang offen, fragt Minimap nach, auch wenn sich ein genannter Eintrag inzwischen geändert hat.

**Type:** bug

**Status:** claimed

**Blocked by:** 568

## Befund

Nachgestellt an der Warteschlange vom Delivery Manager bei der Prüfung von 568, Schwere P2, schon auf `main`:

1. Eine Handy-Nachricht nennt ein Ticket und geht hinaus. Der Ausgang ist offen.
2. Die App startet neu. Das Ticket heißt inzwischen anders.
3. Das Handy schickt dieselbe Nachricht noch einmal. Der Rechner liest den Titel neu, und der Prüfwert weicht ab.
4. `matchCommand` antwortet `wrong-request`. Das gilt in `outcomeOf` (`src/main/device-sessions/waiting-start.ts`) als abgelehnt, und die Nachricht startet unter neuer Kennung ein zweites Mal.

Vorschlag: In der Warteschlange `wrong-request` als `unclear` behandeln, wenn die Kennung schon im Verlauf steht. Das deckt auch Aufträge ab, deren Verweise aus einer neueren Fassung stammen.

## Abnahmekriterien

- [x] Nach einem geänderten Titel gibt es genau eine Übergabe an den Anbieter, und das Handy fragt nach.
  - Prüfung: critical · Unit-Test mit der echten Warteschlange über einen Neustart, ohne die Änderung rot
  - Beleg: test · `waiting-known-order.test.ts`, „fragt nach, wenn das genannte Ticket seit der Übergabe anders heißt“; vorher zweite Übergabe, jetzt keine und `unclear` · 82eaca3ca0
- [x] Dasselbe gilt für einen Auftrag, dessen Verweise diese Fassung nicht kennt und dessen Beleg fehlt.
  - Prüfung: critical · Unit-Test
  - Beleg: test · `waiting-known-order.test.ts`, „… diese Fassung die Verweise des Auftrags nicht kennt und sein Beleg fehlt“; vorher zweite Übergabe, jetzt keine und `unclear` · 82eaca3ca0
- [x] Eine Ablehnung, deren Kennung nicht im Verlauf steht, startet weiter wie bisher unter neuer Kennung.
  - Prüfung: critical · Unit-Test
  - Beleg: test · `waiting-known-order.test.ts`, „schickt eine abgelehnte, die nicht im Verlauf steht, weiter …“; vorher und nachher grün · 82eaca3ca0
- [x] Außerhalb der Warteschlange bleibt `wrong-request`, wie es ist.
  - Prüfung: standard · vorhandene Tests
  - Beleg: test · `native-command-receipts.test.ts` und die Routen `native-repeat-binding`, `native-repeated-attachments`, `native-work-context` unverändert grün · 82eaca3ca0

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vorrang direkt nach Fork #30, neben 578.
- 2027-01-02, gebaut, aufgesetzt auf remote-control/568. Die Warteschlange sieht vor jedem Versuch im Verlauf nach, nicht erst bei `wrong-request`: Auch jede andere Absage, etwa weil der Autopilot den Chat hält, gäbe dem Auftrag sonst eine neue Kennung. Begann er belegt, gilt er als angekommen.
- 2027-01-02, Checks (Linux): Typen, `quality:change`, `quality:static`, 1879 Regeltests und `check:push` grün. Unit-Tests der berührten Ordner und ihrer Aufrufer: 7976 grün, 11 rot, alle in Dateien, die auch auf `main` rot sind. Nicht geprüft: CI, macOS und Windows, E2E, von Hand.
- 2027-01-02, weitere Wege vom Handy. **Verfallene Nachricht, offen:** Nach Abriss und Neustart kennt der Rechner den Auftrag nicht mehr, und das Handy schickt ihn von selbst noch einmal (`outcome.ts`, `resend`). Steht er als verfallen und unklar da, gibt ihm `lapsed-messages.ts` eine neue Kennung, denn „Erneut senden“ sieht genauso aus: eine zweite Übergabe ohne Rückfrage, am Rechner nachgestellt. Das braucht ein Merkmal in der Anfrage und ein eigenes Ticket. **Direktes Senden:** `wrong-request` heißt dort `changed`; von selbst beginnt nichts. **Neuer Chat:** sucht zuerst die Kennung im Verlauf und vergleicht nur den Text. **Antworten auf Fragen:** sehen ebenfalls zuerst im Verlauf nach. **Wecker:** jede Weckung hat eine eigene Kennung. **Routinen:** nutzen weder Warteschlange noch Verlauf eines Chats.
