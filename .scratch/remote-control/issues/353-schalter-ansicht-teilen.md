# 353: Ein Schalter im Eingabefeld teilt die aktuelle Ansicht mit dem Agenten

**What to build:** In der ersten Zeile des Eingabefelds steht ein Schalter „Ansicht teilen“. Solange er an ist, bekommt der Agent mit jeder Nachricht einen Verweis auf das, was der Nutzer gerade sieht.

**Type:** task

**Blocked by:** 351

**Status:** needs-triage

Meldung: FB-134 · Verwandt: 291 (Ansicht einmal über das Plus anhängen), 252 (Agent sieht die offene Session), 269 (in laufende Session schreiben)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026 zur ersten Reihe: „Schalter um aktuelle View zu teilen“ (ganzes Zitat in 351)

**Nutzen:** Der Agent weiß immer, worum es geht, ohne dass man die Ansicht jedes Mal über das Plus anhängt.

## Befund

**Belegt** (nur gelesen): 291 hängt die Ansicht einmalig an eine Nachricht, als Verweis auf Seite, Eintrag und Filter. Der Weg an der Nachricht und seine Prüfung am Rechner sind da. Ein Schalter, der an bleibt, fehlt.

## Abnahmekriterien

- [ ] Der Schalter steht in Zeile 1 und zeigt mit Zeichen und Zustand, ob er an ist. Vorleser hören „Ansicht teilen, ein“ oder „aus“.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ist er an, trägt jede gesendete Nachricht den Verweis auf die Ansicht im Moment des Sendens. Ist er aus, geht nichts mit.
  - Prüfung: critical · Komponententest, Vertragstest
- [ ] Vor dem Senden ist zu sehen, was geteilt wird, etwa „Backlog · Features“.
  - Prüfung: standard · Komponententest
- [ ] Es gehen nur Verweise wie in 291, keine Inhalte und keine Bilder. Liegt die Ansicht in einem anderen Projekt als der Chat, gelten dieselben Regeln wie dort.
  - Prüfung: critical · Vertragstest
- [ ] Anfangs ist er aus. Das Gerät merkt sich die Wahl.
  - Prüfung: standard · Komponententest
- [ ] Ist die Ansicht der Chat selbst, in den man schreibt, geht kein überflüssiger Verweis mit.
  - Prüfung: standard · Unit-Test
- [ ] Der Eintrag im Plus-Menü aus 291 entfällt, sobald der Schalter da ist; es gibt nur einen Weg.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahme: Teilen heißt mitschicken beim Senden, nicht laufend zusehen lassen.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau; gemeinsame Planung mit 268, zuerst Clickdummy.
- 28.12.2026, Feedback: Der Nutzer: „kein clickdummy, mach die änderungen vor release“. Gilt mit 351 zusammen.
- 28.12.2026, Projektleitung: Freigegeben, ohne Clickdummy, vor dem Release 0.1.0. Eigener Pull Request nach #372; Reihenfolge 356 mit 351, 353, 352.
- 29.12.2026, Feedback: FB-156 baut darauf auf (443, 444): Kommt man von einer anderen Seite in den Chat, soll deren Ansicht mitgehen. Das Kriterium „Ist die Ansicht der Chat selbst …“ bleibt richtig, 443 ergänzt für diesen Fall die Herkunft.
- 02.01.2027, Product Manager: Entscheidung des Nutzers: nicht mehr in 0.1.1, sondern im gemeinsamen Eingabefeld für Rechner und Handy (composer/07, Entwurf in Fork-PR 62). **Bitte nicht einzeln bauen.** Die Kriterien hier gelten weiter, bis sie dort stehen; danach schließt der Nutzer dieses Ticket.
