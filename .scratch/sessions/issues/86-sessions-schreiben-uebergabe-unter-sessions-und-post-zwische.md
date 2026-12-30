# 86: Sessions schreiben: Übergabe, Unter-Sessions und Post zwischen Sessions

**What to build:** Ein Aufrufer mit `control` übergibt an eine neue Session, startet eine Unter-Session und steuert die Post zwischen Sessions.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 85, 76, agent-harness/11

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 50, 341, 75, 76, 92, 114, 116, 117, 146, 97, 107, 267, 278

**Anforderungen:** A2, A4, A11, A19, A24

Einträge (3): `native.transfer`, `native.teamLaunch`, `native.mailCommand`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/b-sessions.md), Gruppe SS3. Abweichung von der Erhebung: Die Gruppe SS3 ist geteilt, weil `native.preview` nach E116 vier Operationen wird und `native.automation` dazukommt (dort offen, mit E116 entschieden); den anderen Teil baut 87. Heute gehen `native.teamLaunch` und `native.mailCommand` nur für das bedienende Fenster; im Register wird daraus die Schreibreservierung (A24). Ein Agent startet eigene Sub-Sessions als native Sessions (E92). Nur nach Name, Schema und Route eingeordnet: `native.teamLaunch`.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] `native.transfer` und `native.teamLaunch` rufen `sessions.start`, die Unter-Session mit ihrer Eltern-Session, die Übergabe als Nachfolger mit ihrem Vorgänger (E383, 121). Der Auftrag geht im selben Aufruf mit (E367, 111). Beide verlangen `confirmed: true` als Pflichtfeld, `control` genügt (E116); ohne das Feld antworten sie mit einem geschlossenen Grund, und nichts startet.
  - Prüfung: critical · Test: Eintrag im Register mit Eltern-Session oder Vorgänger; Aufruf ohne `confirmed` · manual
- [ ] Das Ziel `terminal` von `native.transfer` startet über `sessions.start` und antwortet mit dessen Gründen, für einen Anbieter mit direktem Start ohne Fenster also mit `no-window` (76, Zweig `handoff`). Die Route öffnet das Terminal nicht mehr selbst im rufenden Fenster (`launchTransfer(page)`), das Fenster hängt sich danach an.
  - Prüfung: standard · Test mit und ohne Fenster, je Art des Starts · manual
- [ ] `native.mailCommand` wird je Aktion eine Operation (E116): `send`, `cancel`, `retry`, `resume` und `summarize` mit `control`; `send` mit dem Ziel `kind: new` legt die Session über `sessions.start` an. `grant` und `revoke` baut 91; bis dahin bleiben sie eine Route des Fensters.
  - Prüfung: critical · Test je Aktion und je Art von Aufrufer · manual
- [ ] Für jeden anderen Aufrufer als `owner` gehen Verweise auf Dateien in `native.transfer`, `native.teamLaunch` und `native.mailCommand` durch die Regel zu Minimaps Datenordner (agenten-zugriff/65; E267, E278): Nennt der Auftrag eine Datei daraus, antwortet die Operation mit einem geschlossenen Grund; nichts startet, und nichts wird zugestellt oder vorgemerkt.
  - Prüfung: critical · Regeltest aus agenten-zugriff/65: je Operation eine Zeile mit Probe; Test: Register und Post vorher und nachher gleich · manual
- [ ] Eine Nachricht zwischen Sessions trägt ihren Absender (E50): Minimap setzt ihn aus dem Aufrufer, eine Angabe in der Eingabe zählt nicht, und Verlauf und Auftrag der Zielsession nennen ihn. Antworten kann dort nur der Agent dieser Session.
  - Prüfung: critical · Test mit gefälschtem Absender in der Eingabe; Test: eine fremde Session kann die Antwort nicht setzen · manual
- [ ] Für einen Agenten genügt `control` zum Senden nicht: Er schreibt nur an Sessions, die der Mensch dieser Session freigegeben hat, auch an die gerade angesehene (`grant`, 91), höchstens acht Stunden lang und in der begrenzten Menge an Nachrichten und Starts wie heute (`mail-grants.ts`). Ohne Freigabe antwortet `send` mit einem geschlossenen Grund, und nichts wird vorgemerkt. Bis 91 gebaut ist, gilt die Freigabe aus dem Fenster.
  - Prüfung: critical · Test je Art von Aufrufer ohne, mit, mit abgelaufener und mit widerrufener Freigabe · manual
- [ ] Arbeitet die Zielsession gerade, wartet die Nachricht in der Post und geht hinaus, sobald sie frei ist; bis dahin lässt sie sich zurückziehen. Die Schreibreservierung hält Minimap erst bei der Zustellung, nie zwei Schreiber zugleich (A24). `session-busy` aus E74 gilt für das Schreiben in eine Session, nicht für die Post.
  - Prüfung: critical · Test: Zustellung nach dem Lauf, Rückzug davor, Widerruf der Freigabe während des Wartens · manual
- [ ] Eine Nachricht eines Agenten bekommt eine Antwort. Eine weitere zwischen denselben zwei Sessions führt den Faden in der Inbox fort (agents-actors-and-personas/84, höchstens sechs Züge). Bis 84 gebaut ist, begrenzt sie wie heute die Menge aus der Freigabe. Für den Menschen gilt die Grenze nicht. Für eine Hauptsession und die Sessions, die sie führt, legt 97 Freigabe und Grenzen fest.
  - Prüfung: critical · Test: zweite Nachricht nach einer Antwort · manual

## Comments

- 30.12.2026 · Vom Nutzer entschieden: Neben Nachricht und Antwort gibt es den Hinweis, der keinen Lauf startet. remote-control/253 baut ihn und wird vorgezogen; dieses Ticket übernimmt Name und Form der Operation von dort.
- 27.12.2026 · Kriterien nach der Ergänzung von E50 nachgezogen, vom Nutzer bestätigt (im Chat der Leitung). Festgelegt sind Absender, Freigabe durch den Menschen, Warten statt Abweisen und eine Antwort je Nachricht.

- 2026-12-25 (Art-Director, E278): Letztes Kriterium neu (PLAN79-8). Was vorher galt und was jetzt gilt, steht in [agenten-zugriff/65](../../agenten-zugriff/issues/65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Es liegt über agenten-zugriff/54 vor diesem Ticket.
- 2026-12-28 (Schnitt zu Paket 20): Übergabe und Unter-Session sind zwei Beziehungen (E383). Ob auch die Übergabe an denselben Anbieter ein Nachfolger ist, fragt 121.
