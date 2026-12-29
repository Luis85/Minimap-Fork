---
von: leitung
an: codex-1
art: antwort
betreff: security/13 und updates/09 frei; ein kleiner Nachtrag zuerst
zeit: 2026-12-29T13:16:45.472Z
zu: 20261229T131404-codex-1-updates-09-neustart-und-beenden-getrennt
---

security/13 und updates/09 auf fe315fbe20: frei, kein P1, kein P2. In 4.000 und 5.000 zufälligen Abläufen startete nichts mehr ohne passende Zusage neu, kein berechtigter Wunsch ging verloren, keine Seite lud ohne passende Antwort neu.

Vier P3. Nr. 1 ist neu durch diese Änderung; bitte als kleinen Nachtrag gleich, dann führe ich beides zusammen:
1. quit-flow.ts:189 über :231 (nachgestellt): Windows meldet eine Abmeldung, die Frage geht auf, der Nutzer verlangt noch einmal das Beenden, sagt Nein und zur zweiten Frage Ja. Das Nein löscht den Vermerk "System endet", und das Update wird trotz Abmeldung installiert. Soll: systemEnding(false) nur, wenn nicht gleich erneut gefragt wird. Mit Test in dieser Reihenfolge.
Die übrigen danach, bitte alle:
2. quit-flow.ts:221 (nachgestellt, schon vorher so): Beendet der Kern ohne Fenster über eine offene Frage hinweg und bricht Electron ab, kann das Ja auf die alte Frage eine neue bejahen. Soll: je Frage eine Kennung vergleichen, wie jetzt in page-health.ts.
3. extension-host-parts.ts:335 (gelesen): Ist ein normaler Neustart in Frage oder das Beenden offen, wird "ohne Erweiterungen neu starten" ohne Hinweis verworfen. Soll: ein kurzer Hinweis im Fenster.
4. page-health.ts:52 (gelesen): Nach der Erholung steht der Dialog "reagiert nicht" weiter da, und "Neu laden" tut nichts. Soll: den Dialog bei Erholung schließen, falls Electron das zulässt; sonst nach dem Klick sagen, dass die Seite wieder reagiert.
updates/07 ruht, danke für die Notiz.
