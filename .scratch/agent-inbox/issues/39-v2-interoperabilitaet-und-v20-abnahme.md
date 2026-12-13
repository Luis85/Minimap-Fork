---
stage: build
---

# 39: Interoperabilität und V2.0-Abnahme

**What to build:** V2.0 · Leitfall und gesamte Interoperabilitätsmatrix auf beiden Zielplattformen protokollieren.

**Type:** task

**Blocked by:** 32, 34, 37, 38

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q174,180,183,184,203 · [V2-39](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Leitfall und gesamte Interoperabilitätsmatrix unter Windows protokollieren.
- [ ] Vor Freigabe Leitfall und gesamte Interoperabilitätsmatrix auf macOS protokollieren.
- [ ] Messwerte je Plattform dokumentieren.
- [ ] Vor Freigabe zehn Aufgaben der menschlichen Bedienprobe mit Befunden dokumentieren.

## Comments

- 12.12.2026 · Q203 erlaubt nach bestandener Windows-Interoperabilitätsprüfung die Umsetzung von 40–48. macOS und die menschliche Bedienprobe bleiben Freigabebedingungen.

- 12.12.2026 · 6b4439d2e, b4c971a65, 662c0135d · Windows-Prüfung vor Welle 8. [Windows-Matrix](../research/agent-inbox-v2/39-matrix.md) auf 2640068f2 bestanden. 27 Testdateien, 172 bestanden, nur der nicht freigegebene echte CLI-Test übersprungen. Laufzeit 370,46 s. Die Gegenprobe verweigert eine Umleitung des Ergebnisses durch eine unbelegte Frage. Q203 erlaubt 40–48, Messungen, macOS und menschliche Bedienprobe bleiben offen.

- 12.12.2026 · 82745f3cf · Nachprüfung der siebten Welle. Messaufbau für Bildschirmaufnahme und Lastmessung über den Fake-Einstieg. Erstes MCP-Lastbild auf 2640068f2 mit 100 Unterhaltungen und 10.000 Nachrichten: [Zeitüberschreitung und Einzelwerte](../research/agent-inbox-v2/39-mcp-windows-vorher.json). Erste Publikation unavailable nach 30.026,14 ms. Anschließend keine gültige Serie auf dieser Verbindung.

- 12.12.2026 · 226ba0889, f4e1a59f1 · Gebaut in Welle 8, Prüfung am Ende. Gezielte Abfrage und Publikationsbeleg ohne vollständigen Scan. [Nachmessung](../research/agent-inbox-v2/39-matrix.md) auf 16c7c58e7 ohne Abbruch. Beide MCP-Latenzziele verfehlt.

- 12.12.2026 · e46524b37, c6fdc8e5e · Gebaut in Welle 10, Prüfung am Ende. [Windows-Nachmessung](../research/agent-inbox-v2/39-mcp-windows-begrenzt.json) auf e685bef79. Je 20 warme Aufrufe erfolgreich. Agentensuche 81,18 ms p95 im Ziel, Publikation 974,42 ms p95 über dem Ziel von 250 ms. Die Berechtigungsprüfung bleibt auch bei wartender Publikation wirksam.

- 12.12.2026 · 82df33a6e · Erste vollständige Fake-Stufe. `node tests/e2e/run.mjs --stage=fake` auf dem ersten E2E-Build: 199 bestanden, 14 fehlgeschlagen (39,7 min). Timeout/Prüffehler in 07 (3), 28 (1), 41 (2), 42 Zustellung, 43 Verlauf, 44 Übergabe (2), 45 Härtung (3), 46 Vertagen. `Ereignis terminal.exit passt nicht zum Vertrag: exit.code: erwartet number`. Basis e31303e0 separat: 07 7/7 und 28 5/5 bestanden, daher keine Zuordnung als Basisfehler.

- 12.12.2026 · 8a6102202 · Nachprüfung der Fake-Stufe. Der erste Inbox-Nachlauf meldete 10/15 bestanden. Die Aktion Abbrechen im Git-Dialog und die Wiederherstellung im Testprofil waren fehlerhaft behandelt. Nach expliziter Prüfung der Veröffentlichung, Isolierung der Pausen pro Unterhaltung und Öffnen über den Ordnerumschalter bestanden alle 15 Agent-Inbox-Fälle in 4,4 min. Der vorangehende App-Build und die Änderungen an den Testskripten sind getrennt.

- 12.12.2026 · c21a2ac5a · Gesamtprüfung und Korrekturlauf. `npm run check` erreichte die Abdeckungsprüfung. `Test Files 8 failed | 757 passed (765)`, `Tests 12 failed | 8625 passed | 34 skipped (8671)`. Fehler in InboxDelivery, feste-texte, ergebnisformen, anker-mit-rueckfall, v-html-abgesichert, setup, mcp und interoperability. Nach Korrekturen 49/49 in den ersten sieben Suiten und 7/7 bei der Interoperabilität. `quality:change` zuvor mit geschätzter Abdeckung rot, darunter doppelte Socket-Prüfungen und Komplexität in checkpoint.ts, behoben in e7a2aa970. Keine Abnahme ohne erneute Gesamtprüfung.

- 13.12.2026 · Gesamtlauf auf 7015e1cb0 mit 8.690 bestandenen Tests und vier Fehlschlägen. Dreimal delivery-crash.test.ts mit fehlender Meldung „Persistenzgrenze erreicht“ und dispatch.test.ts:215 mit „expected +0 to be 1“. Die Vorübersetzung der Absturz-Fixture (16b0599bd) und die gesteuerte Uhr des Beobachtertests (0b4d59b3a) behielten Fristen und Prüfungen bei. Gesamtlauf danach grün. Desktop-Nachmessung und MCP-Paketwerte stehen in der [Matrix](../research/agent-inbox-v2/39-matrix.md).
- 13.12.2026 · Windows-Matrix erfolgreich. macOS-Matrix und Messwerte, zehn menschliche Aufgaben sowie die verfehlten Leistungsziele bleiben offen. [Messwerte und Gegenproben](../research/agent-inbox-v2/39-matrix.md). `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
