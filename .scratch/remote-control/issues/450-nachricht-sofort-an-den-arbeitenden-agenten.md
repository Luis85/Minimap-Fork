# 450: Eine Nachricht geht sofort an den arbeitenden Agenten, um ihn zu steuern

**What to build:** Im Eingabefeld stellt man ein, was mit einer Nachricht geschieht, während der Agent arbeitet: „Sofort senden“ gibt sie ihm in den laufenden Turn, „Einreihen“ schickt sie wie bisher danach.

**Type:** task

**Status:** needs-triage

Meldung: FB-158 · Verwandt: 251 und 330 (wartende Nachrichten gehen von selbst ab), 244 (Reihenfolge), 351 (Eingabefeld dreizeilig), agent-harness/11 (`sessions.steer`), agenten-zugriff/61 (Remote Control schreibt durch das Tor)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Wir brauchen die Möglichkeit eine Session auch steuern zu können. Aktuell wartet der composer jeden Turn und schickt dann den nächsten Prompt aus der Queue. Ich möchte aber auch Einstellen können, dass der prompt direkt gesendet wird um das modell zu steuern“

**Nutzen:** Läuft der Agent in die falsche Richtung, korrigiert man ihn sofort. Heute wartet man das Ende ab oder bricht ab und verliert den Schwung.

## Befund

**Belegt** (nur gelesen, Stand `origin/feature/idee-bis-backlog`):

- Der Rechner kann eine Nachricht vom Handy schon in den laufenden Turn geben (`steer` in `device-sessions/native-chat.ts`), wenn der Anbieter es anbietet. Sonst reiht er sie ein (`queues`).
- Bei Codex gibt es das (`turn/steer`, bestätigt für die geprüfte Version). Dort geht eine Nachricht vom Handy heute schon sofort hinein, ohne dass man es wählen kann.
- Für Claude hat Minimap keinen solchen Weg; darum wartet dort jede Nachricht. Bei Ollama ist er als nicht unterstützt eingetragen.
- Claude läuft mit `stream-json` auf der Eingabe, und Minimap hält sie während des Laufs offen, um Freigaben zu beantworten (`claude-native/index.ts`, `answers`).
- In einen laufenden Turn nimmt der Rechner nur Text, keine Anhänge.
- Am Rechner gibt es bei passenden Anbietern den Knopf „Jetzt umlenken“ (`NativeQueueControls.vue`).

**Vermutet:** Über dieselbe offene Eingabe nimmt Claude eine weitere Nachricht im Lauf an und liest sie beim nächsten Schritt. Das ist nicht probiert.

## Abnahmekriterien

- [ ] Zuerst eine Probe mit Claude: Nimmt der laufende Turn eine zweite Nachricht an, wann liest er sie, und was geschieht, wenn der Turn gerade endet oder eine Freigabe offen ist? Das Ergebnis steht hier, bevor gebaut wird. Geht es nicht, entscheidet der Nutzer über einen Ersatz.
  - Prüfung: critical · dokumentierte Probe
- [ ] Arbeitet der Agent, bietet das Eingabefeld „Sofort senden“ und „Einreihen“ an. Das Handy merkt sich die Wahl; für eine einzelne Nachricht lässt sie sich ändern.
  - Prüfung: standard · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Vor dem Senden ist zu sehen, welcher Weg gilt. Anfangs gilt „Einreihen“.
  - Prüfung: critical · Komponententest
- [ ] Der Name verspricht nicht mehr, als der Anbieter hält: Liest er die Nachricht erst beim nächsten Schritt, sagt das Eingabefeld das so.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] „Sofort senden“ bricht den Turn nicht ab: Der Agent behält, was er getan hat, und berücksichtigt die Nachricht beim nächsten Schritt.
  - Prüfung: critical · Test am Hauptprozess je Anbieter · Nutzer
- [ ] „Einreihen“ gilt als Vorgabe auch bei Codex. Das ändert das heutige Verhalten: Bisher ging dort jede Textnachricht sofort in den Turn. Die Abnahme weist den Nutzer darauf hin.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Der Verlauf zeigt die Nachricht an der Stelle, an der sie ankam, und ob der Agent sie schon hat. Sie steht nie doppelt da.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Endet der Turn gerade, geht die Nachricht nicht verloren: Sie beginnt dann den nächsten Turn, genau einmal.
  - Prüfung: critical · Test am Hauptprozess mit Wettlauf
- [ ] Eine schon wartende Nachricht lässt sich mit „Sofort senden“ vorziehen; die übrigen behalten ihre Reihenfolge.
  - Prüfung: standard · Test am Hauptprozess, Komponententest
- [ ] Eine offene Freigabe oder Rückfrage wird durch die Nachricht nie beantwortet, und die Rechte des Laufs ändern sich nicht. In einen unbeaufsichtigten Lauf geht vom Handy nichts hinein.
  - Prüfung: critical · Test am Hauptprozess je Fall
- [ ] Kann der Anbieter es nicht oder hängen Dateien an, sagt das Eingabefeld vor dem Senden, dass die Nachricht wartet und warum.
  - Prüfung: standard · Komponententest je Fall
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahmen: „Steuern“ heißt mitgeben ohne Abbruch; die Einstellung gilt je Handy für alle Chats; sie betrifft das Eingabefeld am Handy, am Rechner bleibt „Jetzt umlenken“. Mit Claude als neuem Anbieter dafür erschiene der Knopf auch dort.
- 30.12.2026, Feedback: Laut Projektleitung für 0.1.2 vorgesehen, die Probe mit Claude direkt nach dem Merge von #372. Ihre zwei Ergänzungen (ehrlicher Name, geändertes Verhalten bei Codex) stehen in den Kriterien.
