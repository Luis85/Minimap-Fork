# 106: Backlog bleibt vor dem Sessionstart unter Windows leer

**What to build:** Klären, warum das vorbereitete Feature Alpha unter Windows einmal fehlte. Das Öffnen des Boards soll nach dem Einrichten der Testumgebung zuverlässig funktionieren.

**Type:** bug

**Status:** needs-triage

## Schritte zum Nachstellen

Windows 11, Node 24.20.0, Testbau von `bee4e796d27995f3b5687cf65bb4d0de10d498bd` (#357). Job 07 neben Job 04 starten. In `tests/e2e/jobs/07-backlog-steuern/session-am-ticket-starten.e2e.mjs:79` läuft bereits eine Session. Der Fall öffnet Nordlicht und ruft in Zeile 86 `openBoard` auf.

Erwartet ist die Schaltfläche „Alpha“ in der Region „Feature Backlog“. Beobachtet wurde 30 Sekunden lang „Keine Features“. `ausgangslage.mjs:122` meldete `TimeoutError: locator.click: Timeout 30000ms exceeded` für `xpath=.//button[contains(., "Alpha")]`.

## Abnahmekriterien

- [ ] Bei einer Wiederholung ist belegt, welchen Basisordner die App liest, was darin liegt und welchen Stand das Fenster vor und nach Bereitschaft des Wächters bekommt.
- [ ] Die Ursache ist eingegrenzt und durch einen Test belegt. Beide Fälle bestehen einzeln und zusammen mit dem übrigen Job 07 unter Windows.

## Comments

- 26.12.2026 · Übertrag: Einmal rot, danach allein dreimal grün und Job 07 allein 30/30. Auf `546abeec3` auch neben Job 04 grün. Paket 01: Beide Fälle auf dem Stand von `7e698d6d4b` grün.
- 26.12.2026 · Die vermutete Lücke ist im Code nicht erkennbar. `WorkflowOfWindow.start` in `src/main/workflow/watch.ts` meldet den Wächter vor der ersten Lesung an. `boardEvents` liest bei `ready` noch einmal, auch auf `bee4e796d`. Ein neu angehängter Wächter meldet `rescan`. `tests/unit/main/workflow/watch.test.ts` prüft die Änderung zwischen Lesung und Bereitschaft. Das belegt keine Ursache für den einzelnen Ausfall.
