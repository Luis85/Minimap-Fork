---
stage: verify
---

# 262: Eine Nachricht wird abgelehnt, wenn der Lauf gerade beginnt oder endet

**What to build:** Eine Nachricht vom Handy kommt auch dann an, wenn der Agent während des Schreibens fertig wurde oder ein neuer Lauf begann. Sie geht sofort ab oder wartet, ohne Fehlermeldung.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-064 · Verwandt: 54 (Nachricht kommt genau einmal an), 64 (Nachricht nach dem Lauf), 244 (Reihenfolge), 251 (wartende gehen von selbst ab), 138 (Wecken)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „wenn ich win followup prompt aufsetze und er am ende automatisch gesendet werden soll bekomme ich einen fehler“

Auf seinem Bild steht über dem Verlauf „The session changed or access was denied. Check the latest state.“ Der Agent ist fertig, der Text steht noch im Eingabefeld.

## Was passieren sollte

Arbeitet der Agent noch, wartet die Nachricht und geht danach von selbst ab. Ist er inzwischen fertig, beginnt sie sofort. Der Nutzer muss nichts noch einmal senden.

## Schritte zum Nachstellen

Aus dem Code und den Zeiten abgeleitet, nicht in der App nachgestellt:

1. Am Handy schreiben, während der Agent arbeitet.
2. In dem Augenblick senden, in dem sein Lauf endet, bevor das Handy den neuen Stand hat. Ebenso, wenn gerade eine Weckung einen Lauf beginnt.
3. Die Meldung erscheint, die Nachricht ist nicht angenommen.

## Ursache

**Belegt** (Code gelesen, Zeiten dieses Chats verglichen):

- Jede Nachricht trägt den Stand, den das Handy zuletzt sah. `send` in `native-chat.ts` lehnt mit `changed` ab, wenn der Rechner inzwischen einen anderen hat. Das Handy macht daraus die Meldung auf dem Bild.
- `messageVersion` (`src/shared/remote/native-state.ts`) wechselt mit jedem Beginn und jedem Ende eines Laufs sowie mit jeder Rückfrage.
- Ausgenommen ist nur, wer sich hinter eine schon wartende Nachricht stellt (`behind`, seit 244). Die erste wartende Nachricht ist also nicht geschützt.
- Der Ablauf passt: Eine Weckung startete um 12:22:17 einen Lauf, er endete um 12:22:45. Das Bild ist von 12:22 Uhr und zeigt „ready“, um 12:23:03 kam dieselbe Nachricht beim zweiten Versuch an.

**Vermutet:** Es war das Ende dieses Laufs. Möglich ist auch der Beginn; beides läuft in dieselbe Prüfung. Chats, die oft geweckt werden, trifft es häufiger.

## Abnahmekriterien

- [x] Endet der Lauf zwischen Anzeige und Absenden, beginnt die Nachricht sofort als neuer Auftrag, ohne Fehlermeldung.
  - Prüfung: critical · Unit-Test
- [x] Beginnt in dieser Zeit ein Lauf, auch durch eine Weckung oder am Rechner, wartet die Nachricht auf sein Ende und geht dann von selbst ab.
  - Prüfung: critical · Unit-Test
- [x] Die Nachricht kommt genau einmal an, auch bei Doppeltipp, Verbindungsabriss und genau gleichzeitigem Laufende.
  - Prüfung: critical · Unit-Test
- [x] Stellt der Agent inzwischen eine Rückfrage, beantwortet die Nachricht sie nie versehentlich und erteilt keine Freigabe. Der Text bleibt im Eingabefeld oder wartet, und die Seite sagt, dass eine Frage offen ist.
  - Prüfung: critical · Unit-Test
- [x] Freigaben, Ablehnungen und Antworten auf Rückfragen bleiben an den gezeigten Stand gebunden wie heute.
  - Prüfung: critical · Unit-Test
- [x] Ist das Gerät nicht mehr berechtigt oder der Chat weg, sagt die Meldung genau das. „Session geändert oder Zugriff verweigert“ steht nicht mehr für beides.
  - Prüfung: standard · Komponententest je Grund
- [ ] Am iPhone in einem Chat, der gerade geweckt wird, gesendet: Die Nachricht geht ohne Fehler ab.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahme: Eine gewöhnliche Nachricht braucht die Bindung an den Stand nicht; gemeint war sie für Antworten auf etwas Gezeigtes. Bildinhalte des Nutzers liegen nicht im Repository.
- 27.12.2026, Projektleitung: angenommen, die Annahme gilt: Nur Antworten auf etwas Gezeigtes bleiben an den Stand gebunden. Mit 251 und dem Speichern aus 257 in einem Push, weil 251 sonst seinen Zweck verfehlt: Die erste wartende Nachricht käme weiter nicht sicher an.
- 27.12.2026, Umsetzung: **Gebaut, mit 251 und dem Speichern aus 257 in einem Push.** Die Ursache stimmt.
  - **Neu:** Passt der gezeigte Stand nicht mehr, lehnt der Rechner nicht ab, sondern stellt die Nachricht in die vorhandene Warteschlange. Ist der Chat frei, beginnt sie sofort, sonst nach dem Lauf. Das gilt auch, wenn der Lauf erst während des Absendens endet oder beginnt.
  - **Codex** nimmt Text im Lauf an. In den Lauf, den das Handy schon zeigte, geht die Nachricht weiter sofort; in einen, der erst danach begann, nicht, dann wartet sie.
  - **Offene Rückfrage:** Die Nachricht wartet, die Frage bleibt offen, der Chat steht auf „Braucht dich“. Geprüft für Frage, Befehl, Datei und Werkzeug.
  - **Antworten und Freigaben** auf einen alten Stand lehnt der Rechner weiter ab.
  - **Meldungen:** „Inzwischen geändert“, „Diese Session gibt es am Rechner nicht mehr“ und „Dieses Gerät darf das nicht“ stehen jetzt getrennt.
  - **Belegt:** `message-moment.test.ts`, örtlich grün. Offen: am iPhone.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4, 5 belegt. Offen: 6: Komponententest für „Dieses Gerät darf das nicht“. 7: iPhone.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`PhoneApp.test.ts`): Fehlt dem Gerät das Recht, steht genau das da, und der Text bleibt im Feld (6). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 6. Der Rest braucht das iPhone oder VoiceOver.
