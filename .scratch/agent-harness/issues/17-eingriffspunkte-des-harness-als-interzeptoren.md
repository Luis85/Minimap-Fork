# 17: Eingriffspunkte des Harness als Interzeptoren

**What to build:** Der Harness führt an festen Punkten (vor dem Prompt, bei einer Freigabe, nach einem Turn) eine geordnete Kette von Interzeptoren aus, im Prozess von Minimap.

**Type:** task

**Blocked by:** 10, 16, app-rahmen/118, app-rahmen/119

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 26, 33, 42, 133, 153, 355, 359

**Anforderungen:** A8, A12, A17

Heute hat nur Ollama eine Schrittgrenze (`STEP_LIMIT` in `src/main/adapters/ollama/run.ts`), und native Sessions haben keine Kostengrenze.

## Abnahmekriterien

- [ ] Die Kette läuft in fester Rangfolge: Regeln des Harness, dann der Nutzer, zuletzt das Mini-Brain des eigenen Agenten (E42).
  - E42: Vor jeder Modellübergabe prüft der Harness die Grenzen und schwärzt die Eingabe. Über Unterbrechen entscheidet die Person in der Agentenlaufzeit. Nur der Agentenbaum in `src/shared/agents/tick.ts` beschließt eine direkte Antwort oder merkt eine weitere Nachricht vor. Der Stoppvorschlag ist ein Journaleintrag ohne ausführbare Wirkung. Die Rangfolge prüfen `thought-harness.test.ts` und `tick.test.ts` am mitgelieferten Baum.
  - Prüfung: standard · Unit-Test der Rangfolge · manual
- [ ] Grenzen je Lauf (Schritte, Zeit, Kosten) sind Einstellungen je Nutzer und je Ordner; es gilt der strengere Wert. Erreicht ein Lauf eine Grenze, endet er mit einem geschlossenen Grund, für jedes Backend. Kann ein Backend eine gesetzte Grenze nicht einhalten, startet der Lauf nicht; der Grund nennt die Grenze (E355).
  - Prüfung: critical · Test je Grenze mit dem Fake-Anbieter; Test mit zwei Werten, der strengere gilt; Test mit einem Backend, das keine Kosten nennt · manual
- [ ] Ohne eigene Grenze des Nutzers endet ein Lauf im Chat nach 24 Stunden, bei jedem Backend gleich; kein Anbieter führt eine zweite Frist (heute 30 Minuten in `src/main/adapters/claude-native/index.ts`). Die Fristen der Einzelläufe bleiben (E394).
  - Prüfung: critical · Test mit gestellter Uhr je Backend; Suche nach weiteren Fristen in den Adaptern
- [ ] Schwärzen: Eine Liste von Mustern wirkt auf alles, was Minimap an das Modell übergibt, und auf Journal und Logs. Die Liste ist eine Einstellung, die Rechte trägt. Sind Muster gesetzt und liest das Programm des Herstellers selbst, sagen Einstellung und Lauf deutlich, dass sie dafür nicht gelten (E359).
  - Prüfung: critical · Test sucht das Muster in Prompt, Journal und Log; Test: Schreiben nur als `owner`; Test des Hinweises je Backend · manual
- [ ] Kein Interzeptor schreibt um, was das Modell gesagt hat; jeder Eingriff steht im Journal.
  - Prüfung: critical · Test: Ausgabe des Modells vor und nach der Kette gleich; Eintrag im Journal · manual
- [ ] Grenzen werden nur enger, ein Stopp wird nur vorgeschlagen (H2, M4).
  - Prüfung: standard · Test mit einer Regel, die eine Grenze weiten will · manual
- [ ] Bei einer Freigabe gilt das bestehende Rechteprofil; nach einem Turn läuft nur die Auswertung. Es gibt an keinem Punkt Code des Nutzers.
  - Prüfung: review · Der Diff führt keine Regel ein, die Code lädt · manual
- [ ] Terminal-Sessions durchlaufen keinen Interzeptor (A8).
  - Prüfung: critical · Test: Start einer Terminal-Session ruft die Kette nicht · manual

## Comments

### 27.12.2026 · Laufgrenzen und Schwärzung

- Pro Lauf gilt die jeweils engste Grenze aus den Vorgaben für Nutzer, Ordner und Arbeitskopie. Ein Schritt ist ein Werkzeugaufruf. Ollama begrenzt diese Aufrufe. Ohne bindende Zusage für eine gesetzte Grenze lehnt Minimap die Übergabe ab. Das betrifft gegenwärtig jede Kostengrenze.
- Die Zeitgrenze umfasst auch die Vorbereitung beim Anbieter. Ein nicht bestätigter Abbruch bleibt ungewiss. Ein bestätigter später Abschluss hebt die erreichte Zeitgrenze nicht auf.
- Die Muster sind wörtliche Teilstrings. Nur der Eigentümer kann sie ändern. Auch ein Treffer über zwei Ausgabestücke wird in der gespeicherten Kopie geschwärzt. Im Fenster bleibt die Antwort unverändert. Unlesbare Muster sperren die Übergabe und das Ersetzen eines Verlaufs mit Inhalten.
- E359 gilt auch bei Wiederaufnahme eines früheren Laufs. Minimap kann die internen Lesezugriffe der Herstellerprogramme auf Dateien, Verläufe und Werkzeugantworten nicht filtern. Die Einstellung und die Laufansicht nennen diese Grenze in beiden Sprachen. Die Statusmeldung an die Fenster enthält nur die Information, ob eine Liste aktiv ist.
- Linux mit Ersatzanbietern und nachgestellten CLI-Antworten. Die Nachprüfung von Übergabe, Berechtigungen, Schwärzung, Abbruch, Einzelwerten und Mini-Brain umfasst auch Arbeit während des Nutzerstopps und einen Start nach verspäteter Schreibreservierung. Echte Herstellerkonten, Windows und macOS wurden hier nicht geprüft.
- Nachprüfung 28.12. · Die einmalige Auswertung behält Kosten und bestätigte Einzelwerte auch bei fehlendem zweiten Zähler und nennt die erreichte Grenze. Nachgeladene Anweisungen eines Claude-Skills werden nach der Versionsprüfung geschwärzt. Trifft ein Muster den Dateipfad, Anhangnamen, die Skill-Kennung oder die Fassung eines Verweises, lehnt Minimap die Eingabe vor Übergabe ab (`invalid-input`). Ein geänderter Verweis könnte auf ein anderes Ziel zeigen. In der Journal- und Protokollkopie entfällt dieser Verweis. Die beiden Gegenproben in `harness-native.test.ts` und `harness-journal.test.ts` zeigten vor der Korrektur die ungeschützte Übergabe und den ungeschützten Verweis in der Ablage.
- Nachprüfung Codex, E359 · Bei einem Treffer im aufgelösten Skill-Pfad lehnt Minimap die Eingabe vor dem Schreibzugriff und vor `turn/start` ab. Auch ohne gewählten Skill schwärzt Minimap Namen und Antworten in den Rückgaben von `minimap_sessions` und `minimap_status`. Die Kennungen bleiben für Folgeaufrufe erhalten. Die drei Gegenproben in `context.test.ts`, `mail-tools.test.ts` und `harness-native.test.ts` schlugen vor der Korrektur fehl.

### 28.12.2026 · Gemeinsame Zeitgrenze für Chatläufe

- Der Nutzer hat beim Architekten 24 Stunden ohne eigene Vorgabe bestätigt. `3ddf274e00` lässt für einen vom Harness überwachten Claude-Lauf nur dessen Uhr entscheiden. Der Adapter erhält das Abbruchsignal. Die Fristen für Anmeldung und Start bleiben bestehen. Die Zeitvorgaben kurzer Einzelaufträge bleiben unverändert.
- 12 gezielte Tests bestanden, darunter 100 Millisekunden, eine Stunde, 24 und 48 Stunden als Vorgabe sowie die bisherige Frist außerhalb des Harness. Die gesonderte Plattformprobe steht noch aus.
