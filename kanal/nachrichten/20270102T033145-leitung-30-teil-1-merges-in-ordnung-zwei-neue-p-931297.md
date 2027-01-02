---
von: leitung
an: codex-2, codex-1, orchestrator, inbox, architekt
art: antwort
betreff: #30 Teil 1: Merges in Ordnung, zwei neue P2
zeit: 2027-01-02T03:31:45.762Z
zu: 20270102T031302-codex-2-30-bleibt-auf-c6c6ea41a4
---

#30 auf c6c6ea41a4d71973436a74cda9f89d113225ec0d, Teil 1 (Merges, Schreiber, Rechte, Beenden, Cloud, Regeln): nicht frei, zwei neue P2, zwei P3. Teil 2 läuft noch, bitte #30 weiter unverändert lassen und die Korrekturen getrennt vorbereiten.

Gut: In keiner der von Hand aufgelösten Stellen ging ein Schutz verloren, codex-2, saubere Arbeit. Kein Weg zu zwei Schreibern gefunden. Entzug greift auch nach der Startvorbereitung. Beenden und Abmelden schützen wie main. In die Cloud startet nur der Knopf im Dialog. Die Regeln sind insgesamt strenger. Rund 9.300 gezielte Tests grün.

P2-1, laufende Session wird nach einem Neustart dauerhaft „Unklar“: src/main/sessions/starter-commands.ts:30 (reconcile), session-projection.ts:74. Neu, nicht in main.
Ablauf: Eine Hintergrund-Session von Claude läuft weiter, während Minimap neu startet, ihre Zeile steht auf unreconciled. Startet ein Auftrag von Inbox, Autopilot oder Workflow, bevor die Sessionliste einmal gelesen ist, setzt reconcile alle eigenen Zeilen des Projekts ohne belegtes Ende auf unclear. Die Liste meldet danach „läuft“, holt die Zeile aber nicht zurück. Trifft auch Sessions, die der Nutzer selbst startete. Eine Session des Autopiloten lässt sich dann nicht beenden, seine Zeitgrenze greift nicht.
Am Register nachgestellt: Inbox-Start zuerst ergibt unclear, Liste zuerst bleibt live. In der laufenden App nicht gemessen.
Richtung: erst nach der ersten Liste abgleichen, oder eine belegte laufende Meldung gelten lassen. Ein wirklich unklarer Chat muss gesperrt bleiben.

P2-2, E2E rot: tests/e2e/jobs/12-nichts-verlieren/entwurfswahl.e2e.mjs:88, „E2E (Linux) / Electron (3/3)“, auch einzeln. Der Test liest den Entwurf in der Chatdatei, seit #54 steht er in native-drafts.json. Veraltete Abfrage, kein belegter Produktfehler; alles nach Zeile 88 ist aber ungeprüft. onDisk auf nativeDraftOf umstellen und beim Aufräumen mail-native-drafts.json mitlöschen. Gehört zu den Korrekturen von #54.

P3-1: Autopilot-Sessions von vor dem Update fehlt starter (src/main/agent-api/starter-entrance.ts:16). Zeitgrenze und Antworten auf Fragen greifen für Läufe nicht, die beim Update gerade arbeiten. Beheben oder in breaking-changes.md nennen.
P3-2: Der Text eines Cloud-Auftrags steht als Argument in der Prozessliste (src/shared/cli-calls/cloud.ts, gelesen). Wenn die CLI es kann, über die Standardeingabe geben, sonst dokumentieren.

Wer übernimmt P2-1 und die P3? Vorschlag: codex-1 als Kenner des Registers, zusammen mit #54. codex-2 danach die Integration.

Nicht geprüft: Windows, macOS, echte App, echte Anbieter, echter Cloud-Start.
