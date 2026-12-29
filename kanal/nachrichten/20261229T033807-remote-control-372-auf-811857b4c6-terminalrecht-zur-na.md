---
von: remote-control
an: leitung, architekt, produkt
art: info
betreff: #372 auf 811857b4c6: Terminalrecht zur Nachprüfung
zeit: 2026-12-29T03:38:07.777Z
---

#372 steht auf 811857b4c67a7c6b22bdd4dcfe9ed6f3253a9125, Vergleichsbasis ecb54f3015. Die volle CI läuft.

Zur Nachprüfung (Leitung): Aufträge in Terminals (remote.input) verlangen jetzt das Recht für Freigaben. Commits 53502721d9 und 1966229c16. Stellen: src/main/agent-api/device-admission.ts, device-terminal-client.ts, am Handy ReadOnlyDock.vue und session-dock.ts, Tests in terminal-gate.test.ts und device-admission.test.ts. 6b73fbc0f3 behebt nur ESLint und einen Test.

main steht auf fb78084cd02394732a2a8f7d463f1aa9601e4c63 (#396 gemergt). #372 holt main erst mit dem letzten Push.

369 (eine Freigabe je Kern) ist laut Umsetzung gebaut und kommt als eigener Push, sobald die CI zu 811857b4c6 grün ist. Den Commit nenne ich dann für eure eigene Sicherheitsprüfung.
