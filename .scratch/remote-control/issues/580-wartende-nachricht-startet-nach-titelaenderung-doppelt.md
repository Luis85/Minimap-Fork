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

- [ ] Nach einem geänderten Titel gibt es genau eine Übergabe an den Anbieter, und das Handy fragt nach.
  - Prüfung: critical · Unit-Test mit der echten Warteschlange über einen Neustart, ohne die Änderung rot
- [ ] Dasselbe gilt für einen Auftrag, dessen Verweise diese Fassung nicht kennt und dessen Beleg fehlt.
  - Prüfung: critical · Unit-Test
- [ ] Eine Ablehnung, deren Kennung nicht im Verlauf steht, startet weiter wie bisher unter neuer Kennung.
  - Prüfung: critical · Unit-Test
- [ ] Außerhalb der Warteschlange bleibt `wrong-request`, wie es ist.
  - Prüfung: standard · vorhandene Tests

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vorrang direkt nach Fork #30, neben 578.
