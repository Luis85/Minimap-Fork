---
stage: verify
---

# 431: Offene Fragen eines Agenten lassen sich am Handy sehen und beantworten

**What to build:** Stellt ein Agent eine Interaktion, steht der Chat am Handy unter „Braucht dich“. Ein Tipp zeigt die Frage; Auswahlfragen beantwortet der Nutzer dort, jede andere mit eigener Antwort oder Ablehnen.

**Type:** task

**Status:** ready-for-agent

Gehört zu 430, vor dem Merge von #372.

## Abnahmekriterien

- [x] Wartet der Agent auf eine Entscheidung, steht der Chat am Handy unter „Braucht dich“, mit Mitteilung wie bei einer Freigabe. Nach der Antwort verschwindet beides auf allen Geräten.
  - Prüfung: standard · Test über Hauptprozess und Handyseite
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-questions.test.ts (App und Server), tests/unit/renderer/src/phone/AgentQuestions.test.ts
- [x] Jede Frage ist am Handy zu lesen, auch bei Arten, die dort noch keine eigene Ansicht haben. Was fehlt, wird benannt.
  - Prüfung: critical · Test über alle Arten
  - Beleg: test · tests/unit/shared/interactions/outline.test.ts (alle Arten), agent-questions.test.ts der Erweiterung
- [x] Eine Auswahlfrage lässt sich am Handy beantworten, jede Frage mit eigener Antwort beantworten oder ablehnen.
  - Prüfung: standard · Komponententests, E2E mit Fake-Agent · Nutzer am iPhone
  - Beleg: test · AgentQuestions.test.ts, tests/e2e/jobs/18-vom-handy-weiterarbeiten/frage-am-handy-beantworten.e2e.mjs; offen: Nutzer am iPhone
- [x] App und Handy benutzen denselben Dienst mit denselben Prüfungen von Fassung, Ablauf und Antwortschema.
  - Prüfung: critical · Vertragstest · unabhängige Prüfung
  - Beleg: test · src/main/interaction-frame/answers.ts, geprüft in tests/unit/main/ipc/plugins/interactions/agent-questions.test.ts; offen: Prüfung der Cloud
- [x] Nur ein Gerät mit dem Recht `control` antwortet, ohne kann es lesen. Ein Agent kann die Operation nicht aufrufen.
  - Prüfung: critical · Vertragstest
  - Beleg: test · agent-questions.test.ts, tests/lint/device-admission.test.ts, tests/unit/main/agent-api/owner-refusals.test.ts
- [x] Antworten Rechner und Handy zugleich, gilt eine Antwort. Das andere Gerät zeigt sie, der eigene Text bleibt erhalten.
  - Prüfung: critical · Test mit zwei Geräten
  - Beleg: test · agent-questions.test.ts, AgentQuestions.test.ts, tests/unit/renderer/src/components/interactions/InteractionUnsent.test.ts
- [x] Es geht im Server ohne Fenster genauso.
  - Prüfung: critical · Test über `minimap serve`
  - Beleg: test · tests/unit/main/app/serve-core.questions.test.ts

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben. Eigene Prüfung der Cloud. Auch das Ablehnen verlangt das Recht `control`. Eine beantwortete Frage ist nie eine Freigabe für ein Werkzeug; beides bleibt getrennt.
- 29.12.2026, Projektleitung: Aus dem Kanal übernommen (Architekt, Leitung), gebaut erst nach geprüftem 382. (1) Zuerst ein Commit, der nur verschiebt: Entwurf lesen und setzen, Senden, Ablehnen und Kommentar ziehen aus `interaction-frame/frame.ts` in ein eigenes Modul ohne Browser-Host und Fenster; vorhandene Tests laufen unverändert. (2) Das Handy erreicht es über eine Fähigkeit in `src/shared/capabilities`, umgesetzt in der Erweiterung `interactions`. Ist sie aus, gibt es am Handy keine Fragen. (3) Nicht der Ort zählt, sondern die Fassung: Wer eine veraltete sendet, bekommt „geändert“ und sieht die neue. Die erste Antwort gilt; der zweite Ort sieht sie, ohne Fehler. Vorschläge eines Gastes gelten weiter nur von seiner aktiven Instanz. (4) Antworten dürfen nur gekoppelte Geräte mit `control` und das Fenster, nicht Agenten, CLI oder Client-Tokens. Der Entzug zwischen Öffnen und Senden wirkt. (5) Was am Handy nicht darstellbar ist, steht mit Namen und „am Rechner beantworten“ da. (6) Je ein Satz in ADR 0053 und `docs/architecture.md`.
- 29.12.2026, Projektleitung: **Schnitt zu 433 (Architekt):** Am Handy bleibt ein angefangener Entwurf auf dem Gerät, wie beim Chat. 431 liest und schreibt den Entwurf im Kern nicht und speichert keine Nummer dafür; gesendet wird Antwort plus Fassung der Frage. **Zusätzliches Kriterium:** Beantwortet ein Gerät eine Frage, an der am anderen noch Text offen ist, bleibt dieser Text sichtbar und kopierbar, bis der Nutzer die Frage schließt. Heute räumt der Rahmen ihn weg. Gilt in beide Richtungen.
- 29.12.2026, Umsetzung: Gebaut auf `halt/372-431`, noch nicht gepusht. Die Journey lief einmal mit abgeschalteter Fähigkeit rot (die Frage fehlt) und danach grün. **Drei Funde unterwegs:** (1) Nach einem Neustart fehlte am Handy der Chat, dessen Agent wartet. (2) Startet die Erweiterung der Fragen nicht, blieb die ganze Chatliste am Handy beim Laden stehen; jetzt fehlen nur die Fragen, mit Test gegen beide Arten des Fehlschlags. (3) Die Gliederung einer Frage hatte einen ungewollten Rahmen. Bilder bei 390 und 320 px in beiden Sprachen angesehen.
- 30.12.2026, Umsetzung: **Funde der Cloud zu `656efc34da` behoben.** (1) Ändert eine Frage ihren Stand, nimmt keine Karte des Chats 600 ms lang etwas an. Am Nachbau in Chromium 48 Lagen mit Doppeltipp auf „Ablehnen“ (80 bis 350 ms, zwei und vier Fragen, mit und ohne Verzögerung), keine traf die nächste. (2) Ändert der Agent die Frage beim Schreiben, steht sofort „Die Frage wurde geändert.“ da, die Wahl ist leer, und der Text geht erst nach einer Änderung oder „Text behalten“ hinaus; das übersteht Neuladen. Am Rechner war es ebenso, dort gilt dieselbe Regel im Rahmen und an der Karte im Chat.
  - Dazu: „braucht dich“ auch im Chat statt der Daumen, Öffnen am Anfang der ersten offenen Frage, Möglichkeiten ohne Recht gesperrt sichtbar, der Name der Art als Überschrift ohne Titel, kein „Keine Verbindung“ neben „Beantwortet“, Ansagen für Vorleser und kein Fokus auf der Seite selbst. Verliert das Gerät das Recht beim Senden, heißt es so.
  - Nicht geprüft: echtes iPhone und Android, VoiceOver. Vier weitere Punkte stehen in 448 für 0.1.2.
- 30.12.2026, Umsetzung: **Funde der Integration zu `8cbf1e23c8` behoben.** (1) Arbeitet der Agent neben seiner Frage weiter, bleibt der offene Chat am Arbeiten (`5e9ddfb144`). (2) Weitertippen bestätigt eine geänderte Frage nicht mehr: „Antworten“ bleibt gesperrt, bis der Nutzer „Text behalten“ wählt oder das Feld leert und neu schreibt, am Handy und am Rechner (`64fc465deb`). Am Handy im Nachbau bedient, am Rechner durch Tests belegt.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
