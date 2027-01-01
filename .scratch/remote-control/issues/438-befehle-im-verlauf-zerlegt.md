# 438: Befehle stehen im Verlauf als Liste „Werkzeug: Argument“

**What to build:** Was ein Agent auf der Kommandozeile tut, steht im Chat als kurze, gruppierte Zeile. Aufgeklappt zeigt sie jeden Schritt einzeln als „Werkzeug: Argument“ mit seinem Ausgang, darunter den ganzen Befehl.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-152 · Verwandt: 233 (Ereignis wie ein Werkzeugaufruf), 235 (Freigaben), 242 (Zahlen in „Mehr zum Chat“), 439 (dasselbe in Freigaben), cli-aufrufe/42

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„wenn eiin agent bash nutzt oder sonst irgendwas auf der cli macht möchte ich die tools sauber gruppiert und gelistet sehen können. aktuell sehe ich nur den kompletten befehl, geht das nutzerfreundlicher? […] Lange bash befehler rufen meist mehrere tools mit argumenten auf, kann das einfach gesplittet werden in der ansicht nach „tool: argument“ so dass die tool usage auch im chatverlauf nachvollziehbar wird wenn ich es aufklappe?“ (29.12.2026)

**Nutzen:** Man versteht am Handy, was der Agent getan hat, ohne Shell-Befehle zu entziffern.

## Befund

**Gemessen** (29.12.2026, an den gespeicherten Chats auf diesem Rechner, nur Längen und Trennzeichen gezählt; jeder Aufruf zählt meist zweimal, bei Beginn und Ende):

- 8.172 Einträge zu Befehlen. 99 % enthalten mehr als einen Teil, getrennt durch `&&`, `||`, `;`, `|` oder eine neue Zeile.
- Ein Befehl ist im Median 613 Zeichen lang, jeder zehnte länger als 2.138, der längste 34.327.
- Rund 27 % enthalten `<<`, meist eingebetteten Text oder ein Skript. Bloßes Trennen an Zeichen zerlegte auch diesen Inhalt.

**Belegt** (nur gelesen):

- Ein Werkzeugaufruf kennt Art (`command`, `file`, `read`, `other`) und ein Ziel. Bei Befehlen ist das Ziel der ganze Text (`native-values.ts`).
- Einen Zerleger für Shell-Befehle gibt es nicht. `reading-command.ts` erkennt nur einzelne lesende Befehle und bleibt davon getrennt, weil daran eine Erlaubnis hängt.
- Eine Kurzbeschreibung des Agenten zum Befehl steht nicht in den gespeicherten Aufrufen. Ob der Anbieter eine mitliefert, ist beim Bau zu prüfen.

## Vorschlag

- **Zugeklappt:** eine Zeile mit der Kurzbeschreibung des Agenten, falls vorhanden, sonst den Werkzeugen mit Zahl, etwa „git 3 · grep 2 · python“.
- **Aufgeklappt:** je Schritt eine Zeile: „git: status“, „grep: 'FB-139' in feedback.md“, „cat: schreibt 361-….md, 80 Zeilen“. Pipes stehen als eine Kette beieinander.
- **Eingebetteter Text** steht als ein Teil mit Zeilenzahl da und lässt sich öffnen.
- **Aufeinanderfolgende Aufrufe** stehen unter einer gemeinsamen Zeile.

## Abnahmekriterien

- [ ] Ein Befehl steht aufgeklappt als Liste „Werkzeug: Argument“ in der Reihenfolge, in der er geschrieben ist. Anführungszeichen, Pipes, Umleitungen, Variablen, Klammern und eingebetteter Text werden richtig behandelt.
  - Prüfung: critical · Unit-Test mit mindestens 50 künstlichen Befehlen aller Formen
- [ ] Nichts wird verschwiegen: Jeder Teil des Befehls gehört zu einer Zeile. Was sich nicht sicher zerlegen lässt, steht ganz und unverändert da.
  - Prüfung: critical · Test, der Zeilen und Befehl vergleicht, auch mit fehlerhaften Befehlen
- [ ] Der ganze Befehl und seine Ausgabe sind mit einem Tipp erreichbar und kopierbar.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Zugeklappt nennt eine Zeile, was geschah, ohne Shell-Zeichen. Ein Text des Agenten ist als seiner zu erkennen.
  - Prüfung: review · Komponententest, Bilder bei 390 und 320 px · Nutzer
- [ ] Der Ausgang steht am ganzen Aufruf. An einem einzelnen Schritt steht keiner, solange er nicht sicher bekannt ist.
  - Prüfung: critical · Komponententest
- [ ] Auch Dateien lesen und ändern, Suchen und Werkzeuge anderer Server stehen als „Werkzeug: Argument“ in derselben Form.
  - Prüfung: standard · Komponententest je Art
- [ ] Geheimnisse bleiben in jeder Zeile maskiert, auch wenn das Zerlegen sie trennt.
  - Prüfung: critical · Test: erst maskieren, dann zerlegen
- [ ] Ein Verlauf mit 500 Befehlen und einem Befehl von 35.000 Zeichen öffnet nicht spürbar langsamer. Zerlegt wird erst beim Zeigen.
  - Prüfung: critical · Messung vorher und nachher · standard
- [ ] Das Zerlegen dient nur der Anzeige. Keine Erlaubnis und keine Weckung hängt daran.
  - Prüfung: critical · review
- [ ] App am Rechner und Handy zeigen dasselbe, auch für PowerShell-Befehle; unbekannte Formen stehen ganz da.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: angelegt aus FB-152. Vorschlag: Vor dem Bau einen kurzen Entwurf mit künstlichen Befehlen zeigen, zusammen mit 439.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
- 01.01.2027, Product Manager: Zum Bau frei, keine Entscheidung offen. Paket in `.scratch/releases/specs/arbeitspakete.md`.
