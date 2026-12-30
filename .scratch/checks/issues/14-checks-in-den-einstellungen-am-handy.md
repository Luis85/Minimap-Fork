# 14: Checks in den Einstellungen am Handy

**What to build:** Am Handy gibt es unter „Einstellungen“ neben „Agenten“ die Ansicht „Checks“ für den Pull-Request-Workflow.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 13, PR #372

**Status:** ready-for-agent

## Hinweise

- Vorgabe des Nutzers: für den Anfang nur Bedienung über Remote Control am Handy, als eigene Ansicht ähnlich der Agenten.
- Entwurf, vom Nutzer angenommen: `../prototype/einstellungen/`. Liste mit letztem Ergebnis und Laufzeit. Je Check freigeben und entziehen, Automatik an und aus, Pflicht sehen, jetzt starten. „Mit Agent entwickeln“ öffnet eine Session. YAML bearbeitet nur der Agent.
- Automatik einschalten und Zugriff eines Agenten erteilen brauchen das Recht „Freigaben und Terminaleingaben“ und eine zweite Bestätigung.

## Abnahmekriterien

- [x] Der Nutzer hat die Bilder der Ansicht angenommen.
  - Prüfung: standard · Ansicht am Handy · manual
  - Beleg: Der Nutzer am 2026-12-30: „bilder passen, mach weiter“
- [x] Die Ansicht zeigt die Checks des gewählten Projekts mit letztem Ergebnis und Laufzeit.
  - Prüfung: standard · Komponententest · manual
  - Beleg: test · tests/unit/renderer/src/phone/Checks.test.ts „nennt je Check das letzte Ergebnis und die Laufzeit, zuerst, was auf dich wartet“
- [ ] Der ganze Weg geht ohne Rechner: Ein Agent legt einen Check an, der Nutzer gibt ihn frei, schaltet die Automatik ein und sieht das Ergebnis am Pull Request.
  - Prüfung: critical · E2E in der gebauten App · manual
- [x] Ohne das Recht dazu zeigt das Handy die Checks, ändert aber nichts.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/renderer/src/phone/Checks.test.ts „zeigt ohne das Recht zu Freigaben die Checks, ändert aber nichts“, tests/unit/main/remote-control/checks.test.ts (Server), tests/unit/main/ipc/plugins/checks/phone.test.ts „tut nichts mehr, wenn der Rechner das Recht inzwischen entzog“

## Comments

- 2026-12-29 · Vorgabe des Nutzers, auf PR #372 aufzubauen.
- 2026-12-30 · Der Nutzer nahm die vier Bilder an, samt Automatik und Zugriff am Handy mit zweiter Bestätigung.
- 2026-12-30 · Gebaut. Der E2E-Test `check-am-handy-einrichten.e2e.mjs` geht den Weg ohne Rechner bis zum bestandenen Lauf: Zugriff erteilen, Agent legt den Check an, Inhalt prüfen und freigeben, Automatik einschalten, starten. **Offen bleibt der Pull Request selbst:** In der Testinstanz sind Git und Plattform aufgezeichnet. Dass ein neuer Pull Request den Check startet und dort das Ergebnis steht, prüfen bisher nur Tests ohne App (`commit-checks.test.ts`, `standing.real-git.test.ts`, `Pulls.test.ts`). Das Kriterium bleibt darum offen, bis es an einem echten Pull Request zu sehen war.
- 2026-12-30 · Zugriff vom Handy aus gilt eine Stunde, eine andere Frist wählt man am Rechner.
