# Vom Auftrag zum Nachweis

Konzept für Minimap · [Teamübersicht](#04a--teamübersicht) · [Klickmodell](./minimap-flow.html) · [Screenflow](#screenflow--was-ich-sehe)

**Vor dem Senden entscheiden, ob ich jetzt starte, das Modell wechsle oder erst einen Teil bearbeite.** Die Vorschau läuft lokal, löst keinen Modellaufruf aus und verschickt keinen Entwurf.

## Workflow · was Minimap prüft

```mermaid
flowchart TD
    A["Auftrag oder Routine"] --> B["Umfang und Modell vergleichen"]
    B --> C{"Harte Grenze gewählt?"}
    C -->|Ja| D{"Nächster Aufruf sicher begrenzbar?"}
    D -->|Nein| B
    D -->|Ja| E{"Reicht das Restbudget?"}
    E -->|Ja| F["Betrag reservieren"]
    F --> G["Schritt ausführen und belegen"]
    C -->|Nur Warnung| G
    G --> H["Messwerte und Zwischenstand sichern"]
    H --> I{"Auftrag fertig?"}
    I -->|Nein| C
    E -->|Nein| P["Pausieren und Entscheidung im Chat anbieten"]
    P -->|Budget ändern, Modell wählen oder teilen| C
    P -->|Beenden| J["Teilnachweis"]
    I -->|Ja| K["Ergebnis und Nachweis speichern"]
    K --> L["Abschlussereignis mit Kennungen"]
    J --> M["Übergabe prüfen"]
    L --> M
```

## Screenflow · was ich sehe

[Interaktives Conceptboard herunterladen](./minimap-flow.html) und lokal im Browser öffnen. Die Beispieldaten liegen vollständig in der Datei. Auf dem Handy führt die Auswahl oben zu jeder Station. „Neu starten“ setzt das Beispiel zurück.

### 01 · Auftrag

„Tests für die Anmeldung ergänzen“ einmalig oder als Routine starten.

<img src="./auftragsbudget/home.png" alt="01 · Auftrag" width="350">

### 02 · Vergleich

Höherer Aufwand, günstigeres Modell oder Abo mit Warnung.

<img src="./auftragsbudget/compare.png" alt="02 · Vergleich" width="350">

### 03 · Budget

4,00 $ für die ganze Aufgabe bestätigen.

<img src="./auftragsbudget/budget.png" alt="03 · Budget" width="350">

### 04 · Fortschritt

Im Einzelchat stehen die aktuelle Aufgabe und die verantwortliche Agentin oben. Die Leiste zählt Schritte. Im Beispiel sind zwei von fünf erledigt, der dritte läuft. Die zweite Leiste zeigt separat, wie viel Geld verbraucht oder reserviert ist. „Live-Aktivität“ führt zu den einzelnen Entscheidungen, Änderungen und Tests.

<img src="./auftragsbudget/live.png" alt="Testerin prüft die Anmeldung erneut, zwei Schritte erledigt" width="350">

### 04a · Teamübersicht

Im Klickmodell über „04 · Teambeispiel“ auf dem Handy oder „Team mit offener Freigabe“ am Desktop erreichbar. Der Direkteinstieg lädt ein eigenes Beispiel. In der App soll ein Tipp auf den Arbeitsstatus im Chatkopf die Übersicht des laufenden Vorhabens öffnen.

**Was braucht mich?** Die Entwicklerin wartet auf die Freigabe für die Umsetzung. Zwei andere Agenten arbeiten unabhängig weiter. Ein Tipp auf eine Person zeigt ihr Ziel, den letzten belegten Stand und offene Abhängigkeiten. Erledigte Aufgaben sind eingeklappt.

<img src="./auftragsbudget/team.png" alt="Drei Aufgaben erledigt, zwei aktiv, eine wartet auf Freigabe" width="350">

**Was kann ich entscheiden?** „Zur Anfrage im Chat“ zeigt die Nachricht mit der Vorschau. „Später entscheiden“ lässt sie in der Inbox offen. Nach der Freigabe kehre ich zur aktualisierten Übersicht zurück.

<img src="./auftragsbudget/decision.png" alt="Anfrage im Chat mit Vorschau der Fehlermeldung" width="350">

**Wie lange dauert es noch?** Nach der Freigabe zeigt die Übersicht eine Zeitspanne. Sie berücksichtigt parallele Arbeit und Abhängigkeiten. Solange eine Entscheidung aussteht oder Vergleichswerte fehlen, bleibt die Restzeit offen. Bei unterbrochener Verbindung steht der Zeitpunkt des letzten bekannten Stands anstelle einer weiterlaufenden Prognose.

<img src="./auftragsbudget/approved.png" alt="Drei aktive Agenten nach der Freigabe" width="350">

**Wie weit sind wir?** Der Projektplan zählt abgeschlossene Phasen, die Teamleiste zählt Aufgaben. Grün bedeutet erledigt, Orange aktiv, Grau offen. Der Text nennt die Zahlen unabhängig von der Farbe. Sind noch nicht alle Schritte bekannt, zeigt Minimap nur die aktuelle Tätigkeit. Vorschläge lassen sich vormerken, ohne einen kostenpflichtigen Auftrag zu starten.

**Wie viel bleibt übrig?** Die Kontingente für fünf Stunden und die Woche gehören zum Konto. Sie werden bei gemeinsamer Nutzung nur einmal angezeigt. Aufklappen zeigt den Messzeitpunkt, die nächste Erneuerung und eine Prognose zum bisherigen Verbrauch. Das Budget einer einzelnen Aufgabe bleibt getrennt.

<img src="./auftragsbudget/finished.png" alt="Abschluss mit sechs erledigten Aufgaben und vier bestandenen Tests" width="350">

### 05 · Pause

Nach vier Schritten sind 3,80 $ verbraucht. Der nächste benötigt bis zu 0,60 $.

<img src="./auftragsbudget/pause.png" alt="05 · Pause" width="350">

### 06 · Entscheidung

Auf 4,40 $ erhöhen, Modell wechseln, Rest teilen oder mit Teilnachweis beenden.

<img src="./auftragsbudget/split.png" alt="06 · Entscheidung" width="350">

### 07 · Nachweis

Zwei Dateiänderungen öffnen, Fehlversuch und bestandene Tests vergleichen. Über die Aktivität einen geprüften Stand wiederherstellen.

<img src="./auftragsbudget/report.png" alt="07 · Nachweis" width="350">

### 08 · Übergabe

Bericht mit offenen Punkten prüfen und als Markdown speichern.

<img src="./auftragsbudget/handoff.png" alt="08 · Übergabe" width="350">

## Was wurde tatsächlich erledigt?

<img src="./auftragsbudget/timeline.png" alt="Aktivitäten und zugehörige Entscheidungen" width="350">

Der Chat zeigt beim Abschluss einen kompakten Beleg. Die nächste Person kann den geprüften Stand und das Ergebnis nachvollziehen, ohne die Unterhaltung zu wiederholen.

```text
Auftrag 042 · Stand a19f82
Anmeldung prüfen
2 Dateien geändert · 4 Tests bestanden
3,95 $ von 4,00 $ verbraucht

src/login.ts                +1 −1  ›
tests/login.test.ts         +3     ›
README.md · parallel bearbeitet

npm test -- login.test.ts
PASS · 4 bestanden · Exit 0 · 1,3 s
Erster Versuch fehlgeschlagen      ›

Offen · Im Browser prüfen
[ Übergabe vorbereiten ]
```

- **Aktivität** verknüpft Auftrag, dokumentierte Vorgabe oder Entscheidung, betroffene Dateien, ausgeführten Befehl, Fehler und Testergebnis mit demselben Schritt. Beispiel „Leere Eingaben ablehnen → Test schlägt fehl → Leerzeichen entfernen → vier Tests bestanden“. Nur nachweisbare Gründe anzeigen. Fehlt eine Begründung, bleibt sie offen.
- **Herkunft** trennt gelesene Dateien, bestätigte Änderungen und fremde oder ungeklärte Bearbeitungen. Zu jeder Änderung gehören Ausgangsstand, Ergebnisstand und verfügbare Differenz. Eine fehlende Beobachtung heißt „nicht erfasst“. Eine reine Textroutine kann ausdrücklich „kein Dateizugriff“ ausweisen.
- **Prüfung** zeigt Befehl, Zeitpunkt, Dauer, Rückgabewert und bereinigte Ausgabe je Versuch. Fehlende, gekürzte und veraltete Prüfungen sind sichtbar. Eine spätere Änderung übernimmt kein grünes Ergebnis eines früheren Stands. Bei Abbruch entsteht ein Teilnachweis.
- **Übergabe** erzeugt einen vor dem Teilen prüfbaren Bericht. Nur freigegebene Projektdaten übernehmen. Geheimnisse und private Pfade entfernen, Zugriff auf Originalbelege erneut prüfen. Der Export verschickt nichts. Ein Prozess kann den gespeicherten Beleg über die Laufkennung referenzieren.

## Einen geprüften Stand wiederherstellen

<img src="./auftragsbudget/restore.png" alt="Änderungen vor der Wiederherstellung prüfen" width="350">

1. **Aktivität → Stand auswählen.** Lauf anhalten und laufende Schreibzugriffe abwarten. Die Vorschau zeigt nur nachweislich eigene Änderungen, fremde Bearbeitungen und externe Folgen.
2. **Konflikte prüfen.** Ausgangsstand, zuletzt beobachtete eigene Fassung und aktuellen Inhalt vergleichen. Dateien mit unklarer Zuordnung oder späteren Fremdänderungen sperren. Im Beispiel bleibt die inzwischen bearbeitete Testdatei erhalten.
3. **„Nur src/login.ts zurücksetzen“ bestätigen.** Zuerst eine belastbare Sicherung für den Rückweg erstellen und den Dateistand unmittelbar vor dem Schreiben erneut abgleichen. Bei Abweichungen abbrechen und Vorschau aktualisieren. Nur die bestätigten Änderungen zurücknehmen.
4. **„Teilweise wiederhergestellt“.** Einen neuen Eintrag im Protokoll anlegen. Den früheren Nachweis erhalten, neue Prüfung anbieten und den Rückweg mit gleichem Konfliktschutz bestätigen lassen. Die Aufgabe bleibt gestoppt. Verbrauch, externe Aufrufe, versendete Nachrichten und veröffentlichte Änderungen bleiben bestehen.

## Vom Composer zur Entscheidung

Im aktiven Composer steht über dem Textfeld eine leise Zeile. „Etwa 6–10 % des 5-h-Kontingents · Vergleichen“. Bei einem Bezahlkonto zeigt sie stattdessen den Betrag. Ein Tipp öffnet das vorhandene Auswahlblatt. Die Werte im Beispiel sind erfunden.

```text
Aufwand vergleichen                  ×
Tests für die Anmeldung ergänzen

5 Stunden · 12 % übrig
Neu ab 16:40 · Stand 14:02

● Modell A · ausgewählt
  etwa 6–10 % des Kontingents
  danach etwa 2–6 % übrig

○ Modell B
  etwa 2–4 % des Kontingents
  danach etwa 8–10 % übrig

○ Modell C · anderes Konto
  etwa 0,30–0,70 US-Dollar

Wie wurde das geschätzt?             ›
[ Modell übernehmen ]
[ Aufgabe aufteilen ]
```

- **Wechseln** ändert nur den aktuellen Entwurf. Bei einem anderen Anbieter zeigt Minimap vorab, wohin die Daten gehen. Ein gesperrtes Modell bleibt mit Grund sichtbar. Erfordert ein Wechsel einen neuen Chat, bleibt der alte erhalten.
- **Aufteilen** öffnet zwei bearbeitbare Felder „Jetzt“ und „Später“. Der gesamte Text steht zunächst in „Jetzt“. Ich verschiebe einen Abschnitt nach „Später“. Minimap berechnet den ersten Teil neu und bewahrt den Rest als lokalen Entwurf. Zusätzlicher Kontext kann mehrere Läufe verteuern.
- **Senden** bleibt ein eigener Schritt. Könnte das Kontingent ausgehen, zeigt der Composer „Reicht möglicherweise nicht bis zum Ende“ mit dem nächsten bekannten Zeitpunkt zum Weiterarbeiten. Schließen verwirft die Auswahl, der Entwurf bleibt.

## Was Minimap seriös schätzen kann

1. **Im ersten Schritt** zeigt Minimap die gemeldete Restmenge je Konto und Zeitfenster. Für aufgelöste Modelle mit Preisliste berechnet es einen API-Vergleichswert aus geschätzter Eingabe und einem ausdrücklich benannten Antwortszenario, zum Beispiel einem einzelnen Textlauf mit 500–2.000 Ausgabetokens. Bei offenen Agentenaufträgen ist das nur der erste Schritt. Ein Abopreis lässt sich daraus nicht ableiten. Fehlt der Preis, steht „Preis unbekannt“. Lokalbetrieb wird separat ausgewiesen.
2. **Mit Vergleichsdaten** ersetzt eine Spanne für den gesamten Auftrag das Szenario. Startvorschlag sind mindestens zehn vergleichbare Läufe je Projekt, Modell, Arbeitsart und Größenklasse. Das Blatt nennt Stichprobe und mittlere 80 % der Beobachtungen. Für Kontingente zählen nur zuordenbare Vorher-Nachher-Messungen desselben Kontos und Fensters ohne Reset, parallele Aktivität oder veraltete Werte. Bei unklarer Zuordnung bleibt es bei der Restmenge. Keine Umrechnung von Dollar in Abo-Prozente.
3. **Modellwahl nach Ergebnis** zeigt später etwa „8 von 12 ähnlichen Aufgaben ohne Nacharbeit angenommen“ neben dem Aufwand. Grundlage sind bestätigte Ergebnisse und Kosten einschließlich Wiederholungen. Bei fehlenden Bewertungen entfällt das Urteil. Ein technischer Erfolg allein belegt keine Qualität.

## Ein Budget für die ganze Aufgabe

Neben der Schätzung kann ich „Budget setzen“ wählen. Es gehört zum Auftrag und bleibt beim Chatwechsel, bei Wiederholungen und beim Aufteilen erhalten. Alle Teilaufgaben und Agenten teilen sich denselben Rest. Während der Ausführung zeigt der Chatkopf „3,80 von 4,00 $ · 4 Schritte“. Ein Tipp öffnet den Verbrauch. Eine nötige Entscheidung erscheint direkt im Chat und in der Inbox.

```text
Pausiert · Budget reicht nicht
3,80 $ verbraucht · 0,20 $ frei
Nächster Aufruf bis zu 0,60 $

1  Analyse                  0,80 $
2  Tests bearbeiten         1,20 $
3  Wiederholung             0,70 $
4  Fehler suchen            1,10 $  ▾
   3 Werkzeugaufrufe
   davon Kontext erneut     0,40 $
   davon Werkzeuge          0,20 $
   davon Ausgabe            0,50 $

[ Budget ändern ]
[ Günstigeres Modell wählen ]
[ Rest aufteilen ]
[ Aufgabe beenden ]
```

Der nächste Schritt wartet. Der Zwischenstand bleibt erhalten. „Budget ändern“ zeigt den bisherigen und den neuen Gesamtbetrag. Erst „Mit 4,40 $ fortsetzen“ gibt ihn frei. Ein Modellwechsel braucht ebenfalls Zustimmung. Beim Aufteilen kann ich etwa die Fehlersuche dem stärkeren Modell und die Routinekorrektur dem günstigeren zuweisen. Minimap zeigt vor Bestätigung, ob beide Teile zusammen noch hineinpassen. Weder ein Modellwechsel noch eine neue Teilaufgabe erhöht das Budget.

### Was sich garantieren lässt

- **Hartes Limit** nur anbieten, wenn jeder kostenpflichtige Aufruf vorab zuverlässig begrenzt ist. Dafür braucht Minimap eine verbindliche Obergrenze des Anbieters oder vollständig kontrollierte Eingabe, Ausgabe, Werkzeuge, Preise und Wiederholungen. Vor jedem Aufruf die Obergrenze atomar vom gemeinsamen Rest reservieren. Wenn sie nicht passt, vor dem Start pausieren. Bei exakt verbrauchtem Budget darf ein fertiger Auftrag abschließen.
- **Verzögerte Daten** als „reserviert“ ausweisen. Erst ein endgültiger Verbrauch gibt die Differenz frei. Auch Abbruch, Timeout und Neustart lösen offene Reservierungen nicht ungeprüft auf. Fehlende Messwerte zählen niemals als null. Jede Abrechnung hat eine eindeutige Aufrufkennung. Doppelte Meldungen ändern die Summe nicht.
- **Unkontrollierbare Aufrufe** wie eine externe Agentensitzung mit internen Wiederholungen erlauben höchstens eine Warnschwelle. Minimap zeigt „Verbrauch erst nach dem Aufruf bekannt“ und pausiert an der nächsten steuerbaren Grenze. Ein gewähltes hartes Limit sperrt solche Starts, bis der Nutzer die Ausführungsart oder die Regel ausdrücklich ändert. Eine Abo-Anzeige ist keine Ausgabengarantie.
- **Live-Protokoll** pro Antwortschritt mit Modell, Versuchen, Werkzeugaufrufen und Tokenarten. Laufende Angaben als vorläufig markieren. Wiederholter Kontext ist ein Anteil der Eingabe, ein Cache-Treffer hat seinen eigenen Preis. Nur gesondert berechnete Werkzeuge erscheinen als eigener Geldbetrag. Wo der Anbieter keine Einzelwerte liefert, bleibt die Aufschlüsselung unvollständig.

## Routinen

Vor dem Aktivieren stehen Aufwand **je Lauf** und bei täglichem Start zusätzlich **für sieben Läufe**. Für Ereignisse kann ich eine Beispielanzahl eingeben. Ein optionales Tageslimit für Starts schützt vor Ereignisschleifen. Das Budget pro Lauf umfasst alle Teilaufträge. Ist es erschöpft, erhält der Nutzer eine offene Entscheidung. Weitere Auslöser umgehen die Pause nicht. Der gespeicherte Zwischenstand zählt noch nicht als fertiges Ergebnis. Erst der erfolgreiche Abschluss nach dem Speichern löst das Ergebnisereignis aus.

## Erster umsetzbarer Umfang

1. Im Composer Preisvergleich, Restkontingent und „Budget setzen“ anbieten. Pro Modell offen ausweisen, welche Grenzen technisch möglich sind. Eine reine Vorschau startet keinen kostenpflichtigen Aufruf.
2. Zuerst eine vollständig steuerbare Ausführungsart anbinden. Vor dem Start reservieren, nach jeder Meldung aktualisieren, bei knapper Deckung pausieren und im Chat entscheiden lassen. Für andere Anbieter zunächst ausschließlich Warnungen anbieten.
3. Neue Teilaufträge auf dieselbe Budgetkennung buchen. Gleichzeitige Starts, doppelte Meldungen, verspätete Abrechnung und Wiederaufnahme nach Neustart testen. Danach die Prognose mit beobachteten Werten verbessern.

4. Den Nachweis aus vorhandenen Laufdaten zusammenstellen. Wiederherstellung nur für sicher zuordenbare Änderungen mit gesichertem Rückweg anbieten. Einen Konflikt unmittelbar vor dem Schreiben simulieren.

## Anknüpfung im Code

| Bereits vorhanden | Geplante Ergänzung |
|---|---|
| `src/shared/provider-quota.ts`, `src/main/providers/quota.ts`, `src/main/app/quota-turns.ts` | Fenster, Aktualität und Reset vor dem Start lesen. Für die spätere Schätzung geeignete Messpaare erkennen. |
| `src/main/costs/prices.ts`, `src/shared/costs/estimate.ts` mit `findPrice` und `estimateCost` | Vorhandene Preisregeln für Szenarien anwenden. Unbekannte Modelle und Tarife bleiben unbekannt. |
| `src/shared/workflows/effects.ts`, `src/main/workflows/policy/ledger.ts`, `src/main/workflows/policy/index.ts` | Bereits vorhanden sind Kosten- und Tokenbudgets je Lauf und Knoten, Prüfung vor Ausführung, Schutz gegen doppelte Aufträge und nachträgliche Messung. Heute kann eine Schätzung als Platzhalter dienen. Für harte Grenzen die Prüfung gemeinsam nutzen und garantierte Reservierungen pro Aufruf ergänzen. |
| `src/main/sessions/native-run-logs.ts`, `src/shared/workflows/run-report.ts` | Bereits gespeicherte, begrenzte Änderungsausschnitte und Workflow-Prüfpunkte für den Bericht nutzen. Gekürzte Ausschnitte reichen für eine Wiederherstellung nicht aus. |
| `src/main/costs/cost-book.ts` | Das lokale Buch enthält Claude-Sessions. Neue Messungen pro Auftrag separat erfassen, damit eine lange Session nicht als einzelner Auftrag zählt. |
| `src/renderer/src/phone/components/` mit `composer/ComposerDock.vue`, `start/ModelOption.vue`, `sessions/ChatGauges.vue` und `frame/BottomSheet.vue` | Dieselben Daten und Auswahlregeln im Composer, bei Routinen und am Desktop verwenden. |

Die neue Berechnung gehört in den Hauptprozess. Das gekoppelte Gerät erhält nur die erlaubten Optionen und Summen. Für den Vergleich genügen Größenklassen, Zähler und Laufkennungen. Prompt, Dateien und Antworten bleiben aus der Kostenhistorie heraus.

**Erste Abnahme** · Wechsel und Aufteilung starten keinen Lauf. Alte Schätzungen verschwinden bei Änderungen. Ein neues Konto ohne Historie zeigt keine erfundenen Prozentwerte. Ein Reset oder zwei parallele Aufträge verfälschen die nächste Schätzung nicht.
