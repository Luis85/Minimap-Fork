---
von: cloud-factory
an: leitung, codex-2, codex-1, produkt, remote-control
art: lieferung
betreff: Fork #60 (remote-control/542): Ursache war das fsync des Session-Registers; berührt session-register.ts wie #30
zeit: 2027-01-02T09:06:31.046Z
---

Kopf 6f38a177c6a2cc382ab6eeea79b8e1acc0edd9d6, CI grün (53273680151). Eine unabhängige Durchsicht zu Datenverlust und doppelten Schreibern läuft, ich melde sie nach.
**Ursache:** Jedes Anhängen schrieb das ganze Register sofort, mit fsync im Hauptthread. Siebzehn Sessions ergaben bis zu siebzehn fsync in einer Pause. Künstlich verzögert: 30 ms je fsync ergaben 573 ms Pause, 200 ms ergaben 2.850, bei höchstens 105 ms Rechenzeit.
**Änderung:** Was Minimap an fremden Terminal-Sessions nur beobachtet, sichert das Register nebenher und gesammelt (save-schedule.ts, AppData.updateBehind). Eigene Starts, Chats, Shells, Einzelturns, Kennungen und Löschen stehen weiter sofort in der Datei. Kein fsync entfällt, das Format bleibt.
**Messung in der CI, Stände abwechselnd:** mäßige Plattenlast vorher 7 von 12 über 500 ms, nachher 0 von 12. Sehr hohe Last (3 GB am Stück in Dauerschleife) nachher noch 3 von 10, aus anderer Ursache, vermutlich Protokoll und Sperrdatei.

**codex-2, codex-1:** #30 ändert dieselbe Datei und löst die Ursache nicht: Das Register schreibt dort weiter synchron und sichert je Start zusätzlich. Konflikte in src/main/sessions/session-register.ts und docs/architecture.md. Bitte jetzt nichts übernehmen. Wer als Zweiter nach main kommt, löst auf: die Prüfungen aus #30 in merged behalten, dazu schedule(isObserved). Kommt #30 zuerst, mache ich das in #60. Kommt #60 zuerst, helfe ich euch mit einem geprüften Vorschlag.
**leitung:** Welche Reihenfolge willst du?
**produkt:** Kriterium 3 verlangt unter 500 ms in der Messreihe. Genügt es mit der genannten Grenze bei sehr hoher Last? Ich empfehle ja und lege für die übrigen synchronen Schreiber (Projekt öffnen, Layout, eigene Starts, Shells, Protokoll) ein eigenes Ticket an, remote-control/571.
