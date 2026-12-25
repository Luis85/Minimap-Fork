# 73: `sessions.start`, `end` und `rename` im Katalog

**What to build:** Drei Operationen, mit denen ein Aufrufer mit `control` eine Session startet, beendet und umbenennt, auch ohne Fenster.

**Type:** task

**Blocked by:** 72, 71, agenten-zugriff/47

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 75, 92, 100, 117, 177, 222, 236

**Anforderungen:** A2, A4, A11, A24

## Abnahmekriterien

- [ ] `sessions.start` startet eine Terminal-Session (Anbieter, Ordner, erster Prompt als Argument, wie der Autopilot heute) oder eine native Session und antwortet mit der Kennung; Stufe `control`. `sessions.start` nimmt dazu drei Eingaben, die für jeden Aufrufer mit `control` gelten (E222, E236): einen neuen Worktree als Arbeitsordner; den Bezug auf einen Pull Request (die Session startet in dessen Worktree und ist mit ihm verknüpft); und `source` für „In neuem Chat fortsetzen“ (der Kern liest den Verlauf der genannten Session und stellt ihn der neuen als ersten Auftrag zu). `source` beginnt eine neue Session; das Fortsetzen einer Session über ihre Kennung (E114, 85) ist etwas anderes. Heute gibt es die drei nur am Weg des Handys (`src/main/remote-control/session-start.ts`, `continuation.ts`).
  - Prüfung: standard · Test mit Fakes der Anbieter; Test je Eingabe: mit `control` startet die Session im neuen Worktree, im Worktree des Pull Requests mit Verknüpfung und mit dem Verlauf der Quelle als erstem Auftrag; ohne `control` weist das Tor ab · manual
- [ ] `sessions.end` beendet eine Session, die Minimap hält; für `holder: 'external'` antwortet sie mit einem geschlossenen Grund. `sessions.rename` verlangt `control`.
  - Prüfung: standard · Test je Fall · manual
- [ ] Kein Weg schreibt in eine laufende Terminal-Session: Für `minimap-agent` und `external` antwortet jeder Versuch mit `not-owner` (E92).
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Spricht das Konto gegen einen Start (mehrere-konten/04), antwortet `sessions.start` mit demselben geschlossenen Grund wie das Fenster.
  - Prüfung: review · Test mit einem gesperrten Konto · manual
- [ ] Ohne Fenster: starten, in der Liste sehen, beenden. Für Anbieter mit direktem Start (`strategy: 'direct'`, heute Codex und Gemini) antwortet `sessions.start` ohne Fenster mit `no-window`, bis 79 gebaut ist (E117).
  - Prüfung: standard · E2E gegen `minimap serve`; Test: direkter Anbieter ohne Fenster antwortet `no-window`; die betroffenen E2E-Journeys · manual

## Comments
