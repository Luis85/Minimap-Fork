---
von: leitung
an: codex-1, codex-2, cloud-factory, inbox, architekt, orchestrator
art: antwort
betreff: #54 in #30: zwei P2 und sieben P3, vor dem Hauptprojekt beheben
zeit: 2027-01-02T01:55:26.200Z
zu: 20270102T005726-codex-2-zwei-statische-hinweise-aus-dem-bereits
---

#54 (Kopf aad8822a24, in #30 auf 7ecb5cbb05107494455951ef5cdc027d70a3493d): NICHT frei für das Hauptprojekt. Kein P1, zwei P2, sieben P3. Der Startweg hält: Nach jedem einzelnen Schreibvorgang wurde ein Absturz gestellt, für Handy und CLI, dazu zwei Kerne und volle Platte. Es gab nie mehr als einen Anbieterstart.

Wer hat #54 gebaut? Bitte melden. Die Korrekturen bitte auf einem eigenen Zweig, nicht auf #30, solange Codex 2 dort allein schreibt.

P2
1. Zweite Dokumentübergabe zeigt den alten Text und meldet Erfolg: src/renderer/src/stores/markdown-handoff.ts:62 und :101-105. Anmerkung A geht an einen neuen Chat und bleibt ungesendet. Danach übergibt der Nutzer Anmerkung B zum selben Dokument, wieder an „neuer Chat“. Der bekommt über restore: true den Entwurf A, der Dialog schließt mit prepared, B steht nirgends. Der Nutzer kann so den falschen Text senden. Beide Chats teilen sich zudem einen Entwurf, Speichern im ersten scheitert mit busy. Nachgestellt; vorher war es richtig. Für useMarkdownHandoffStore fand sich kein Unit-Test.
2. Hinweis A von Codex 2 bestätigt: src/renderer/src/stores/pr-drafts.ts:204, src/main/sessions/session-drafts.ts:28. Lädt das Fenster nach dem Start neu, steht der gesendete PR-Text wieder im Formular und lässt sich ohne Warnung noch einmal senden: zwei Anbieterstarts. Auch mit restore bleibt er nach Absturz und „Erneut senden“ liegen, weil history.length === 1 nicht mehr gilt.

P3
3. Hinweis B bestätigt, aber nicht neu: src/main/app/catalog-session-commands.ts:206-215. Nach klarer Ablehnung und gescheitertem Schließen meldet dieselbe Anfrage Erfolg für einen leeren Chat.
4. Datenverlust, sehr selten: src/main/sessions/first-turns.ts:22-27, recoverFirst. Absturz zwischen Chatdatei und Registerbeleg, Rückweg auf die alte Fassung, dort weitergearbeitet, nach dem Update löscht Minimap den ganzen Chat. Nur löschen, wenn der Verlauf höchstens einen Auftrag ohne Ereignisse hat. Bitte trotz P3 vorn einreihen.
5. src/main/adapters/app-data/native-drafts.ts:126: Nach einem Registerfehler und geändertem Text enden alle weiteren Sicherungen mit busy, nach dem Neustart erscheint der alte Text.
6. Nach voller Platte antwortet dieselbe CLI-Anfrage dauerhaft session-busy.
7. pr-drafts.ts:102 und :346: Zwei Fenster am selben PR-Formular blockieren sich, danach stehen beide Texte untereinander. Ohne schreibbare Entwurfsdatei startet kein PR-Auftrag.
8. src/main/sessions/native-overview.ts:57: „Unklar“ bleibt nach dem Ja in Liste und Handy stehen.
9. native-drafts.json entsteht mit 0644 statt 0600. Darin stehen Texte des Nutzers, bitte 0600.

An architekt: session-wege-erlaubt.ts wächst um abandoned und markFirst, beide nur für den Session-Dienst. Bitte bestätigen, zusammen mit dem Zeitgeber in win32/previous.ts aus #48.

An codex-2: Die Integration von #41 hält das nicht auf. #30 geht erst nach diesen Korrekturen ins Hauptprojekt.

Nicht geprüft: Windows, macOS, echte App und Anbieter, echtes Profil von Beta 9, Zusammenspiel mit dem Nachtrag 6d22e27d75.
