# 251: Wartende Nachrichten gehen nach jedem Ende eines Laufs von selbst ab

**What to build:** Sobald der Agent seinen Lauf beendet, geht die älteste wartende Nachricht vom Handy von selbst ab, auch nach einer Ablehnung, einer Unterbrechung oder einem Fehler. „Jetzt senden“ braucht es nur noch, wenn Minimap wirklich nicht senden kann oder darf.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-054 · Verwandt: 64 (Nachricht nach dem Lauf), 244 (Reihenfolge und Grund, wird hier geändert), 245 (Status bei wartender Nachricht), 138, 139 (Weckungen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Nachrichten die onhold sind sollen automatisch gesendet werden sobald der agent seinen turn beendet hat“

**Nutzen:** Wer eine Nachricht hinterlässt, kann das Handy weglegen. Sie bleibt nicht liegen, bis jemand nachsieht.

## Befund

**Belegt** (nur gelesen, `waiting-messages.ts`, `waiting-start.ts`):

- Von selbst geht die nächste Nachricht nur nach einem abgeschlossenen Lauf ab. Nach einer abgelehnten oder offen gebliebenen Freigabe, einer Unterbrechung oder einem Fehler hält die Warteschlange an („On hold because …“) und wartet auf einen Tipp oder eine weitere Nachricht.
- Eine einzige abgelehnte Freigabe hält sie auch dann an, wenn der Lauf danach normal zu Ende geht.
- „On hold because the chat did not accept it“ (`blocked`) steht auch da, wenn zuletzt ein anderer Lauf endete als der erwartete. Das ist kein Grund, der den Nutzer braucht.

**Offen:** Welchen Grund der Nutzer zuletzt gesehen hat, ist nicht bekannt.

## Vorschlag

| Grund heute | Künftig |
| --- | --- |
| Freigabe abgelehnt oder offen geblieben | geht nach dem Lauf von selbst ab |
| Lauf unterbrochen | geht von selbst ab |
| Lauf mit Fehler beendet | geht von selbst ab; scheitert auch ihr Lauf, halten die übrigen an |
| Anderer Lauf kam dazwischen | geht nach diesem von selbst ab |
| Chat nimmt sie nicht an, etwa Projekt geschlossen oder Konto abgemeldet | hält an, geht ab, sobald es wieder möglich ist |
| Offen, ob sie ankam | hält an, der Nutzer entscheidet |
| Angehängter Eintrag fehlt | hält an, der Nutzer entscheidet |

## Abnahmekriterien

- [ ] Endet ein Lauf nach abgelehnter oder offen gebliebener Freigabe, durch Unterbrechen oder mit einem Fehler, geht die älteste wartende Nachricht ohne Zutun ab, auch bei geschlossener Handyseite. Die übrigen folgen in ihrer Reihenfolge, jede nach dem Ende des vorigen Laufs.
  - Prüfung: critical · Unit-Test je Ende
- [ ] Eine abgelehnte Freigabe bleibt abgelehnt. Die nächste Nachricht beginnt mit denselben Rechten wie bisher und erst, wenn der Lauf wirklich zu Ende ist.
  - Prüfung: critical · Unit-Test
- [ ] Scheitert nach einem Fehler auch der Lauf der nächsten Nachricht, halten die übrigen an und nennen den Grund. Es gibt keine Kette scheiternder Läufe.
  - Prüfung: critical · Unit-Test
- [ ] Ist offen, ob eine Nachricht ankam, oder fehlt ein angehängter Eintrag, geht sie weiterhin nicht von selbst ab.
  - Prüfung: critical · Unit-Test
- [ ] Kommt ein anderer Lauf dazwischen, etwa durch eine Weckung oder vom Rechner, geht die Nachricht nach diesem ab.
  - Prüfung: critical · Unit-Test
- [ ] Konnte der Chat sie nicht annehmen, geht sie von selbst ab, sobald er es wieder kann. Nach dem Ende der Freigabe des Handys geht nichts mehr ab.
  - Prüfung: critical · Unit-Test
- [ ] Jede Nachricht geht genau einmal ab, auch wenn der Nutzer im selben Moment „Jetzt senden“ oder „Zurücknehmen“ tippt.
  - Prüfung: critical · Unit-Test
- [ ] Während des Laufs steht an der Nachricht „Wartet“ und nicht „Pausiert“, die Session zeigt „Arbeitet“ (245), und „Zurücknehmen“ geht bis zum Absenden.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Unterbricht der Nutzer am Handy einen Lauf, während eine Nachricht wartet, sagt die Handyseite beim Unterbrechen, dass diese Nachricht danach abgeht, und „Zurücknehmen“ ist von dort erreichbar.
  - Prüfung: standard · Komponententest · Nutzer

## Comments

- 27.12.2026, Feedback: Annahmen: „Turn beendet“ heißt jedes Ende, auch „Unterbrechen“ durch den Nutzer. Wer nach dem Unterbrechen nichts mehr senden will, nimmt die Nachricht zurück. Gemeint sind Nachrichten vom Handy; die Warteschlange am Rechner hat eigene Regeln und bleibt hier, wie sie ist.
- 27.12.2026, Projektleitung: angenommen, die Annahmen gelten. Kriterium zum Unterbrechen ergänzt: Wer anhält, soll nicht davon überrascht werden, dass sofort der nächste Lauf beginnt. Bauen vor 249, eigener Push nach Schritt C. Die Warteschlange am Rechner bleibt, wie sie ist.
