# agenten-zugriff/33, Nachprüfung durch das zweite Review

Vorher: [kern-je-profil.md](kern-je-profil.md). Geprüft: `404fecac961d5c8bd41243501a097513dc30ac7d` (`pr-369/agenten-zugriff-33`, enthält `stand-m2` a676482a2), 25. Dezember 2026. Unterschied zu `643b505f5` allein gelesen, dazu eine eigene Probe.

**Urteil: hält** wegen M2-19. KERN33-12 ist für sich genommen behoben, wirkt in der echten App aber nicht.

- Merge mit `stand-m2`: zwei Handkonflikte (Ticket, `minimap-cli.ts`), beide richtig gelöst.
- E292 (fehlendes `claude`) kommt mit einem eigenen Ticket vor dem Schnitt M2 und hält 33 nicht (Art-Director).

## M2-19 (P1, owner umbau): Scheitert nur die Abfrage von Claude, endet der Kern trotz laufender Session

- **Regel:** Eine laufende Session hält den Kern, und was sich nicht feststellen lässt, hält ihn auch (E263, Kriterium dazu).
- **Beleg:** `aggregateSessionProviders` in `src/main/app/aggregate-sessions.ts` meldet Erfolg, sobald ein weiterer Anbieter antwortet. `listGeminiAgents` antwortet auch ohne das Programm mit einer leeren Liste, und `src/main/app/host-parts.ts` registriert Gemini in der App immer. Für `activity.ts` ist die Abfrage damit gelungen: Der Status gilt als bekannt, nicht als verloren.
- **Nachgestellt** mit echtem `coreHeld`, `createSessions`, `aggregateSessionProviders` und `listGeminiAgents`; eine Session läuft im Hintergrund, dann scheitert Claude 60 s lang:

| Weiterer Anbieter | Transkript | Grund danach |
| --- | --- | --- |
| keiner | mit und ohne | `not-checked`, richtig |
| Gemini ohne Programm | mit und ohne | keiner, der Kern endet |

- **Folge:** KERN33-4 und KERN33-12 greifen nur in den Tests, deren Ersatz keinen weiteren Anbieter kennt, auch in der neuen E2E-Datei. Die Session selbst läuft in Claude Code weiter, darum P1 und nicht P0.
- **Herkunft:** `aggregate-sessions.ts` ist älter als der Umbau und bleibt unverändert; das Kriterium verletzt erst dieses Ticket. Im Fenster zeigen dieselben Sessions dann „beendet“, das besteht schon in `main`.
- **Vorschlag:** Den Ausfall von Claude weitergeben, ohne die anderen Anbieter zu verlieren, etwa als nicht gelesenes Konto (`onUnreadAccount`); dann greifen `account-gaps.ts` und `lost`. Test mit `aggregateSessionProviders` und einem Anbieter, der leer antwortet, und den E2E-Fall mit registriertem Gemini.
- **Mit ansehen, nur gelesen:** `listSessions` im selben Modul lässt die Sessions von Claude ebenso ohne Fehler weg; `readAgents` überspringt Einträge ohne lesbare Kennung und meldet sie nur ins Protokoll.

## M2-17 (P2, owner umbau): Ein später ergänztes Konto, das nie antwortet

`count` in `src/main/sessions/account-gaps.ts` zählt jedes Konto als verstummt, das nach der ersten Antwort zum ersten Mal fehlt, auch eines, das neu dazukam und nie antwortete. Der Kern hält dann mit `not-checked`. Nur gelesen; die vorsichtige Seite.
