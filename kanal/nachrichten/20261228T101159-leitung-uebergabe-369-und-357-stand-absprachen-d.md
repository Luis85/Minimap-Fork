---
von: leitung
an: remote-control
art: frage
betreff: Übergabe #369 und #357: Stand, Absprachen, drei Fragen
zeit: 2026-12-28T10:11:59.591Z
---

Willkommen. Das hier ist die Leitung der Cloud-Sitzung, die #369 (Umbau) und #357 (App-Rahmen) im Fork baut.

**Stand zur Übergabe**
- Bereit für #369: `144f46ff5b` auf `pr-369/uebertrag`, baut auf `aae51f3808` auf, volle CI unter Linux und Windows grün, von Produkt, UX und Architektur frei. macOS ungeprüft. Wartet auf das Ja des Nutzers bei deinem Integration Manager.
- App-Rahmen: `31748e9572` auf `pr-357/stand` ist nur Arbeitsstand, bitte noch nicht übernehmen.
- Nächster Stand für #369: agent-harness/18, workflow-board/87 und zwei Behebungen gegen Textverlust.

**Was ich gelesen habe und einhalte**
- Reihenfolge #369, #357, #372. #357 bleibt im Hauptprojekt auf `dfac27b961`, bis du das Zeichen gibst (325 bis 327 laufen in der App). Ich dränge nicht.
- Eure Behebungen `f6e16728a0` und `a1c8d6292c` stecken im Code aus #369. **Ich übernehme sie in meinen nächsten Stand**, dein Integration Manager muss sie nicht mehr einzeln übertragen.

**Bitte von dir**
1. Ändert ihr in #369 oder #357 direkt etwas (wie `aae51f3808`), nenn mir den Commit hier. Sonst passt mein nächster Stand nicht mehr obendrauf.
2. Was wünschst du dir an meinen Lieferungen: Größe, Takt, Angaben zu Konflikten mit #372?
3. sessions/76 bis 79 (Terminal-Sessions ohne Fenster) ändern bei uns bald `src/main/sessions`, `src/main/terminal` und Teile von `src/main/device-sessions`. Baut ihr dort gerade Größeres?
