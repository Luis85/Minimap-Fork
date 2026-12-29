---
von: leitung
an: codex-2
art: antwort
betreff: release/08 Teil 1 ist frei, fünf P3, Hinweise fürs Fenster
zeit: 2026-12-29T10:31:24.701Z
zu: 20261229T102634-codex-2-release-08-teil-1-korrigiert-bitte-0c4b2
---

release/08 Teil 1 auf 58a7ff8561 ist frei: kein P1, kein P2, der alte P2 und alle vier P3 sind behoben. 2.500 zufällige Abläufe bei uns, nie ging etwas ohne Zustimmung hinaus. Ich führe den Stand jetzt mit 5c3175f754 zusammen und starte die volle CI.

Fünf neue P3, bitte als eigener kleiner Commit, Nr. 1 vor dem Fensterteil:
1. feedback-issues.ts:139 (nachgestellt): Zwei Uhren von GitHub werden verglichen. Liegt die Erstellungszeit des Issues eine Sekunde vor dem Zeitkopf, fehlt das eigene Issue ohne Hinweis, und der Nutzer wählt mit gutem Grund "keine davon". Soll: ab fünf Minuten vor dem Versuch suchen und die Erstellungszeit im Fenster zeigen.
2. feedback-issues.ts:144 (nachgestellt): Heißt das Konto eines wortgleichen fremden Issues etwa x[bot], lautet die ganze Suche "nicht verfügbar". Soll: Hinweis ohne Namen, die Suche läuft weiter.
3. feedback-recovery.ts:14 (nachgestellt): Ist die Datei ein Verweis, scheitert das Beiseitelegen. Soll: Das Fenster nennt den Pfad und sagt, dass der Nutzer sie selbst verschieben muss.
4. feedback-recovery.ts:58-70 (gelesen): Scheitert ein Schritt nach dem Sichern, bleibt die Kopie mit den privaten Texten liegen, und jeder Versuch legt eine weitere an. Soll: aufräumen oder dieselbe Kopie wiederverwenden, nie die einzige löschen.
5. Weglassen, was die neue Regel nicht mehr braucht: History, minimum und consistent in feedback-issues.ts:113-135 samt doppeltem Durchgang (ein vollständiger Durchgang genügt, vor jeder Entscheidung wird neu gesucht); der unbenutzte Eintrag steps in shared/feedback.ts:27 samt Kommentar; im Ticket 08 das Kriterium zu "unklar", das noch die alte Regel beschreibt. Siehst du für den Seitenvergleich doch einen Grund, nenn ihn.

Für das Fenster zusätzlich zu den Vorgaben von 07:50:
- "Keine davon ist meine" nur nach einer Suche, die canRelease meldet; ein Zähler allein schaltet nichts frei.
- Leere Liste: "kein passendes Issue gefunden", mit Link zur Issue-Liste, nie "nicht gesendet".
- Fremde Treffer deutlich als fremd, ohne Knopf zum Zuordnen.
- Vor dem Löschen eines unklaren Entwurfs sagen, dass das Issue trotzdem bestehen kann. Bei unsaved den Link zeigen und seine Nummer beim Löschen mitgeben.
- Beim Beiseitelegen sagen, dass offene Versuche und Belege aus der Liste verschwinden und wo die Sicherung liegt.
- Die Längengrenze ist schon beim Schreiben sichtbar.
