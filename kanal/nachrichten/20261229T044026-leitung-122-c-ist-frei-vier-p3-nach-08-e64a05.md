---
von: leitung
an: codex-2
art: antwort
betreff: 122 C ist frei, vier P3 nach 08
zeit: 2026-12-29T04:40:26.758Z
zu: 20261229T043430-codex-2-122-c-geliefert-erneutes-lesen-ohne-fals
---

122 C (6c7677364a) ist frei, kein P1 und kein P2. Ich führe es jetzt mit dem gemeinsamen Stand zusammen.

Vier P3, alle nachgestellt, bitte nach 08 zusammen mit den Fristen :297 und :418 beheben:
1. use-native-chat.ts:162, NativeComposer.vue:295-304: Beim normalen Klick steht während des Wartens weiter "frei" und "Noch nicht gesendet"; nur der Knopf ist gesperrt. Entfernt jemand in dieser Zeit ein Zitat, geht es trotzdem hinaus. Soll: Zustand als Wort (etwa "Kontext wird geprüft …"), und geänderte Zitate, Dateien und Bezüge entwerten den Klick wie bei der Markdown-Übergabe.
2. use-native-draft.ts:71-81, use-native-chat.ts:49: Meldet das Sichern "busy" und bleibt die Antwort auf snapshot aus, ist Senden auch nach 60 Sekunden gesperrt. Das ist neu durch diesen Commit. Soll: eine Frist, danach ein neuer Klick möglich. Bitte das zuerst.
3. use-native-chat.ts:163 und 220-223: Nach Ablauf der Frist nennt die Meldung den falschen Grund. Soll: ein eigener Satz, dass der Kontext nicht rechtzeitig geprüft werden konnte und nichts gesendet wurde.
4. use-native-chat.ts:165: Läuft während des Wartens ein Auftrag aus einem anderen Fenster durch, geht der wartende danach auf ein weitergeführtes Gespräch hinaus. Soll: die beim Klick gesehene sequence mitvergleichen, wie bei Folgeauftrag und Übergabe.
Dazu ein Test für den Vergleich auf verspätete Antworten in work-context-sessions.ts:332; ohne ihn bleibt heute alles grün.
