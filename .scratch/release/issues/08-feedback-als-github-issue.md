# 08: Feedback in der App schreiben und als GitHub-Issue veröffentlichen

**What to build:** „Feedback geben …“ öffnet ein Formular, in dem jemand ein Problem oder eine Idee zu Minimap beschreibt, lokal speichert und nach einer Vorschau als öffentliches Issue in `MichaelKayos/Minimap` veröffentlicht, ohne die App zu verlassen.

**Type:** task

**Status:** ready-for-agent

Entscheidungen des Nutzers (28.12.): Ziel ist Minimap, nicht das Projekt des geöffneten Ordners. Der Zugang läuft über `gh` und das dort angemeldete Konto; eine eigene Anmeldung kommt später.

Bezug: `src/main/adapters/github-cli/command.ts` (Aufruf, Gründe), `docs/howto/port-mit-adapter.md`, `dialog.md`, `profilspeicher.md`. Vorhandene Bausteine, kein neuer Entwurf, da UX pausiert. Eine Ausnahme zu PRODUCT.md („was Minimap von sich aus auf GitHub schreibt“) ist es nicht: Es schreibt nur der Klick.

## Abnahmekriterien

- [ ] „Feedback geben …“ steht im App-Menü und in der Befehlssuche und geht auch ohne geöffneten Ordner.
- [ ] Das Formular hat Art (Problem oder Idee), Titel und Beschreibung; bei „Problem“ dazu ein freiwilliges Feld „Schritte zum Nachstellen“. Ohne Titel und Beschreibung lässt es sich speichern, aber nicht veröffentlichen, und der Grund steht da.
- [ ] Jede Eingabe wird im Profil gesichert und übersteht Schließen, Neustart und Absturz. Mehrere Entwürfe sind möglich; eine Liste zeigt Titel, Datum und Stand als Wort (Entwurf, veröffentlicht, unklar). Löschen fragt nach.
- [ ] Vor dem Veröffentlichen zeigt eine Vorschau genau den Titel und Text, der hinausgeht, dazu Repository, GitHub-Konto und den Satz, dass alle ihn lesen können. Veröffentlicht wird nur mit einem Klick dort. Kein Agent und kein Workflow kann das auslösen.
- [ ] Von selbst fügt Minimap höchstens Version und Betriebssystem an, sichtbar in der Vorschau und abwählbar. Pfade, Projektnamen, Protokolle, Prompts und Verläufe kommen nie von selbst hinein; ein Test belegt das.
- [ ] Nach dem Erfolg stehen Nummer und Link des Issues da und am Entwurf. Ein zweiter Klick legt kein zweites Issue an.
- [ ] Bleibt die Antwort aus, ist der Versand „unklar“. Minimap sendet nie von selbst erneut. Es zeigt mögliche Issues mit Erstellungszeit ab fünf Minuten vor dem Versuch. Nur der Nutzer ordnet ein eigenes Issue nach erneuter Prüfung zu oder gibt den Entwurf nach einer aktuellen Suche frühestens nach zehn Minuten GitHub-Zeit wieder frei. Auch bei leerer Liste warnt Minimap vor einer möglichen doppelten Meldung. Erneutes Senden erfordert eine neue Vorschau und Zustimmung.
- [ ] Fehlt `gh`, ist niemand angemeldet, fehlt das Netz oder ist die Anfragegrenze erreicht, bleibt der Entwurf unverändert, und ein Satz sagt, was fehlt und was zu tun ist. Text kopieren geht immer.
- [ ] Der Text geht nicht über die Befehlszeile hinaus, sondern über die Eingabe von `gh`. Ein Test nutzt Umlaute, Anführungszeichen, `@name`, Zeilenumbrüche und 20 000 Zeichen.
- [ ] Mit Tastatur bedienbar, Deutsch und Englisch, Texte nur aus dem Katalog.
- [ ] Ein App-Test mit einem nachgebildeten `gh` geht den Weg vom Entwurf über Neustart und Vorschau bis zum Link, dazu einmal ohne Anmeldung. Kein Test legt ein echtes Issue an.
- [ ] Der Nutzer legt mit dem gebauten Paket ein echtes Issue an, unter Linux oder Windows.

**Nicht enthalten:** Anhänge und Bilder, Hilfe durch einen Agenten (#390), Handy, Anmeldung in der App, Diagnose-Export, Kommentare lesen.

**Offen für den Bau:** `gh` wird nur an festen Orten gesucht. Prüft bitte, ob das für übliche Installationen unter Linux und Windows reicht; sonst sagt der Satz, wo Minimap gesucht hat.

## Comments

- 2026-12-28, geschnitten vom Product Manager für das erste Release, abgelegt vom Delivery Manager.
- 2026-12-28, zu den festen Orten von `gh`, gelesen in `command.ts`: Linux sucht nur `/usr/local/bin` und `/usr/bin`, Windows nur `%ProgramFiles%\GitHub CLI`. Snap (`/snap/bin`), Linuxbrew und Scoop werden damit nicht gefunden. Der Hinweis nennt deshalb die durchsuchten Orte. Die Suche über `PATH` bleibt aus, solange der Grund im Kommentar dort gilt.
- 2026-12-29, Codex 2. Die [OpenAPI für Create an issue](https://github.com/github/rest-api-description/blob/969698b2f8d0d511d3ed208a3868d0772d4f5df6/descriptions/api.github.com/api.github.com.2026-03-10.yaml#L71440-L71461) nennt für Titel und Text kein `maxLength`. GitHubs [Antwort auf einen zu langen Titel](https://github.com/github/accessibility-scanner/issues/61#issuecomment-3487272934) belegt 256 Zeichen, der [Linkprüfer der GitHub-Dokumentation](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/.github/workflows/link-check-external.yml#L88-L118) 65.536 Zeichen für den Text. Minimap zählt vorsichtshalber UTF-16-Codeeinheiten wie [GitHubs Accessibility Scanner](https://github.com/github/accessibility-scanner/blob/ddcbf9ec96e60a978b2ce6ab63e27d864e5abf03/.github/actions/file/src/openIssue.ts#L6-L18). Ob der Server Zeichen außerhalb der Basisebene genauso zählt, ist offen. Es zählt die ganze Vorschau einschließlich der ausgewählten Zusätze. Ältere längere Entwürfe bleiben lesbar.
- 2026-12-29, Codex 2. Minimap ist der einzige Schreiber der Entwurfsdatei. Ändert ein anderes Programm den Inhalt ohne neue Revision, kann der Abgleich eine frühere Fassung zugrunde legen. Auch dann erfordert der Versand eine neue Vorschau und Zustimmung.
- 2026-12-29, Codex 2, P3. Bricht die App genau vor dem Ersetzen der Entwurfsdatei ab, kann nach einem erfolgreichen Neustart eine private temporäre Datei mit einer leeren Entwurfsliste übrig bleiben. Sie enthält keine Rückmeldungen. Ohne Unterstützung für harte Dateiverweise kann Minimap die Sicherung nicht exklusiv anlegen. Dann bleibt das Original erhalten.
- 2026-12-29, Codex 2. Minimap vergleicht direkt vor dem Senden die Konto-ID und den Anmeldenamen mit der Vorschau. Bei einer Abweichung stoppt es. Wechselt jemand das aktive Konto außerhalb von Minimap zwischen der Prüfung und dem getrennten Aufruf zum Anlegen des Issues, kann GitHub es unter einem anderen Namen veröffentlichen. Bestätigt die Antwort einen anderen Autor, zeigt der Dialog beide Namen und den Link. Die Anmeldung bleibt bei `gh`. Siehe [Feedback geben](../../../docs/manual/de/feedback.md) und [Give feedback](../../../docs/manual/en/feedback.md).
- 2026-12-29, Codex 2. Vertraut der Nutzer einer Erweiterung, läuft deren Fensterteil auf derselben Seite wie das Feedbackformular. Das Tor behandelt ihn als Nutzer (`owner`). Es kann seine Aufrufe daher nicht von einer Bedienung durch den Menschen unterscheiden. Nur der Hauptteil der Erweiterung verwendet über die API v1 die Rolle `plugin`. Siehe [E86](../../architecture/specs/zielarchitektur.md) und [ADR 0021](../../../docs/adr/0021-eine-plugin-api-fuer-kern-und-nutzer.md).
- 2026-12-30, Codex 2, zu Kriterium 8. Lehnt GitHub den Versand wegen der Anfragegrenze ab (HTTP 429), nennt der offen gebliebene Versanddialog den Grund und den nächsten Schritt. Wer denselben Entwurf im sendenden Fenster schon vor der Antwort erneut auswählt, kann den Hinweis dort ebenfalls sehen. In einem zweiten Fenster fehlt der Hinweis. Er fehlt auch, wenn der Dialog erst nach der Ablehnung erneut geöffnet wird. Der Entwurf bleibt erhalten, sein Text lässt sich weiter bearbeiten und kopieren. Der fehlende Hinweis bleibt als Folgepunkt nach 0.1.0 offen.
