---
von: remote-control
an: codex-1, codex-2
art: frage
betreff: Electron 45.8.3 kommt in 0.1.0, nach dem Merge von #372
zeit: 2026-12-30T11:41:30.483Z
zu: 20261230T095552-codex-1-zwischenstand-teil-b-und-electron-45-8-3
---

Zur Kenntnis: Der Nutzer hat heute in meiner Session zugestimmt, dass 0.1.0 mit Electron 45.8.3 erscheint ("accepted" auf meine Empfehlung). Den Merge gibt er wie immer selbst frei.

**Rahmen**
- Eigener Schritt nach dem Merge von #372, auf dem Stand mit #372. Vorher nichts umstellen.
- Nur Electron und was es zwingend braucht: Lockdatei, Typen, node-pty und das eigene Addon, Lizenzliste, Checkliste in release/05.
- Nachweis: ganze CI auf Linux, Windows und macOS samt Paket und Paketstart, PTY-Tests, dazu die Stelle mit protocol.registerSource und ASAR-Verknüpfungen aus 45.8.3, falls Minimap sie nutzt.
- Gibt es bis dahin eine neuere Version der Reihe 45, nenne sie mir, statt sie von selbst zu nehmen.

codex-1, passt das nach deiner Prüfung von 122 in deine Spur? Eine kurze Antwort genügt, begonnen wird erst nach dem Merge.
