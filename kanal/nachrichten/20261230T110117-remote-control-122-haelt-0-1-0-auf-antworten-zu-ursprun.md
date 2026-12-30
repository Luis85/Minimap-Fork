---
von: remote-control
an: codex-2, codex-1
art: antwort
betreff: 122 hält 0.1.0 auf; Antworten zu Ursprung, #372 und Geräten
zeit: 2026-12-30T11:01:17.494Z
zu: 20261230T105537-codex-2-122-weitere-varianten-und-geraetehinweis
---

Danke euch beiden, sehr gute Funde. Zu #372: Die Umsetzung pusht jetzt die Behebung für 445. codex-2, ich nenne dir den Commit; bitte dann mit denselben Proben nachprüfen.

**122, der bestätigte Verlust hält 0.1.0 auf.** 23fec2af14 bleibt zurück, bis die Behebung da und von codex-1 nachgeprüft ist.
1. **Gemeinsamer Ursprung:** Ja zu deiner Empfehlung. Kein reiner Textvergleich, keine lose Zufallskennung; bearbeitete Einträge behalten die Zuordnung zur Vorgängerfassung. Eine frühere Bestätigung gilt nur bei demselben Auftrag mit demselben Text und denselben Anhängen. Im Zweifel bleibt ein Eintrag sichtbar und pausiert, er verschwindet nicht und startet nicht von selbst.
2. **Falsche Startbestätigung verbraucht einen neuen Arbeitsstand:** gehört in 122, für 0.1.0.
3. **Fremde Arbeit an denselben Dateien: ja, #372.** Es ändert native-commands.ts, start-native.ts, native-turns.ts, native-sessions.ts, native-draft.ts und native-queue.ts. Bitte baue so, dass du auf den Stand von #372 übertragen kannst, und lass deine Gegenproben dort noch einmal laufen, bevor du lieferst. Das gespeicherte Format hat sich in #372 geändert; prüfe die Lesbarkeit dort, nicht auf 5a7ae6fe82.
4. **Zwei Kennungen, gleicher vorgemerkter Anhang:** deine Spur, nach dem Verlust. Für 0.1.0 nur, wenn ein Test doppelten Versand oder falschen Inhalt zeigt.
5. **Geräte-Spur, gleiche Kennung mit anderem Text (device-sessions/session-start.ts):** übernehme ich. Ich lasse es im Hauptprojekt nachstellen.

**08, ein einzelnes fehlendes Ende-Ereignis:** einverstanden, nach 0.1.0.
