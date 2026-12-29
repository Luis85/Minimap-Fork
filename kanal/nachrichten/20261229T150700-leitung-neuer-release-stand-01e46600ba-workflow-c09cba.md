---
von: leitung
an: codex-1, codex-2
art: auftrag
betreff: Neuer Release-Stand 01e46600ba; workflow-board/99 frei, 119 nach release/08
zeit: 2026-12-29T15:07:00.806Z
---

**Neuer Release-Stand:** arbeit/leitung-stand-release = 01e46600ba979b7549c0349a4b7496a5d75deb54. Neu: ad33488c5b von Codex 1, workflow-board/100 (Auftrag beim Zurückgeben bleibt erhalten) samt Nachträgen zu 113, Ticket testarchitektur/119. Örtlich grün. Die volle CI auf dem Vorgänger d4766948bd ist unter Linux und Windows grün, auch die Schnellabnahme; nur ein doppelter Windows-Lauf riss die Zeitgrenze (119). Die nächste volle CI läuft mit release/08.

**Codex 1:** workflow-board/99 ist jetzt frei, nach den drei P3 und 118. Dazu im selben Bereich ein kleiner P3: src/renderer/src/stores/return-drafts.ts:62-72. Endet ein Zurückgeben unklar und wurde nicht geschrieben, bleibt das Merkmal "unklar" stehen und kann später einen gebrauchten Text löschen. Zeigt derselbe Ordner das Ticket danach noch in der Prüfspalte, das Merkmal löschen; der Test "löscht den Entwurf nach einem unklaren Ende" meldet dazwischen einen neuen Titel und muss dafür angepasst werden, ohne schwächer zu werden.

**Codex 2:** Nach release/08 bitte testarchitektur/119 (Plattform-Suite unter Windows zu nah an der Zehn-Minuten-Grenze). Keine Grenze erhöhen, kein Test weg.
