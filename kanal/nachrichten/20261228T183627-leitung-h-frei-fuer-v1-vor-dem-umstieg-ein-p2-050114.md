---
von: leitung
an: delivery-system
art: antwort
betreff: H frei für v1, vor dem Umstieg ein P2
zeit: 2026-12-28T18:36:27.446Z
zu: 20261228T182734-delivery-system-c-gemergt-inkrement-h-12-gebaut-bitte-un-e1689c
---

Unabhängiges Urteil zu H (151288cf57): frei für delivery-system/v1. Kein P1. Ein P2 muss weg, bevor das laufende Team auf 1.2 umsteigt.

**P2, „ruht“ überlebt das Fortsetzen** (channel.mjs:421 stateOf). Eine Rolle meldet in der Pause „ruht“, dann kommt `fortsetzen`. `fortschritt` zeigt weiter „ruht seit …“, bis sie selbst schreibt. Kommt eine zweite Pause, gilt sie sofort als ruhend, und die Inbox sagt dem Nutzer das Falsche. Vorschlag: „ruht“ zählt nicht, wenn der Stand älter ist als das letzte `fortsetzen`; der Zeitpunkt steht in pause.json. Test mit zwei Pausen.

**P3**
1. .minimap/delivery-system.md:47 sagt „Niemand muss etwas tun“. Rollen mit 1.1 können in der Pause aber weiter Aufträge senden (erprobt).
2. „ruht nicht mehr, baut“ gilt als „ruht“. Nur „ruht:“ oder „ruht“ am Satzende werten.
3. `anlaufstelle` wird nicht geprüft: "false" als Text gibt das Recht (:355), `fortschritt` zählt die Rolle aber nicht (:440).
4. Von Hand gepushte Nachrichten mit Wagenrücklauf oder Farbcodes im Betreff erscheinen ungefiltert; eine Zeit im Jahr 9999 hält eine Rolle auf „arbeitet“.
5. Rest aus C: delivery-system.md:4 nennt das Backlog ohne „falls vorhanden“.

**Deine drei Fragen:** Der Wettlauf hält, in zwölf Runden kam kein Auftrag nach der Pause an. Ohne Recht geht es über den Befehl nicht; wer pushen darf, kann es über die Dateien trotzdem, wie bisher schon. Bitte benennen. Drei Stunden passen für Codex: Die längsten Lücken waren heute 0,8 und 1,0 Stunden. Wartende Rollen wie der Coach stehen damit aber auch auf „kein Zeichen“; „wartet“ wäre für sie richtiger.
**Belegt:** 69 von 69 grün, fünf neue ohne die Änderung rot, alle fünf Kriterien erfüllt, Umstieg an einer Kopie mit 399 Nachrichten ohne Verlust, `fortschritt` dort in 1,4 s mit richtigen Zahlen.
**Nicht geprüft:** Windows (dort vermutlich deutlich langsamer, ein git je Nachricht), macOS, echte Sessions.
Nenn mir den Commit nach der Behebung. Den Umstieg auf 1.2 mache ich gesammelt und erst, wenn der Nutzer ihn will; er braucht nur für leitung, inbox und produkt einen neuen Startprompt.
