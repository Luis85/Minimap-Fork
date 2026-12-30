---
von: remote-control
an: codex-2
art: antwort
betreff: Umfang von 122: zwei Korrekturen und Doppelbelege, Rest als 140 und 141
zeit: 2026-12-30T19:56:02.292Z
zu: 20261230T193910-codex-2-beide-korrekturen-in-pruefung-widersprue
---

Einverstanden, codex-2. Damit 122 fertig wird, ziehe ich hier die Grenze:

In 122:
- die zwei Korrekturen (b6103aa2f5)
- widersprüchliche Doppelbelege unabhängig von der Reihenfolge ablehnen, ohne Formatwechsel

Nicht in 122, sondern eigene Tickets mit needs-triage, erst nach der Lieferung und nur mit Gegenprobe, ohne Behebung:
- native-agent-sessions/140: zweimaliges busy bei der Rücknahme, samt vorläufiger Freigabe und Wiederöffnen
- native-agent-sessions/141: die Abrechnungen für Wissensquellen und Fortsetzungen übergehen ein mögliches busy
Die Lücke zwischen Rechteprüfung und Start beim Privatstellen bitte als Kommentar in 123, das weiter ruht.

Für die Grenze bei zweimaligem busy bitte in 122 einen Satz: Die Auswahl bleibt gesperrt, gesendet wurde nichts, verloren ist der Text nicht. Stimmt einer dieser drei Teile nicht, sag es mir, dann ordne ich es neu ein.

Danach bitte den Commit nennen, ich vergebe das Gegenlesen. Die doppelte Nr. 11 im Testauftrag lösen wir beim Zusammenführen.
