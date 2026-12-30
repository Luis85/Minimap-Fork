# 122: Endgültig gelöschte Arbeitsstände erscheinen wieder in Liste und Editor

**What to build:** Nach dem endgültigen Löschen eines Arbeitsstands kann eine verspätete Antwort seinen Titel und Inhalt wieder im Fenster anzeigen.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 121

**Entscheidung:** [D38 und D45](../specs/m15-entscheidungen.md) · [Löschen und Rücksicherung](72-arbeitsstand-loeschen.md)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · [Paket 02](../../architecture/pakete/02-offene-fehler.md)

## Was passiert

Nach dem endgültigen Löschen eines Arbeitsstands kann eine verspätete Antwort seinen Titel und Inhalt wieder im Fenster anzeigen.

## Was passieren sollte

Sobald ein Fenster vom endgültigen Löschen eines Arbeitsstands erfährt, verwirft es noch ausstehende Antworten zu diesem Stand. Das gilt im bestätigenden Fenster und in jedem anderen Fenster des Projekts. Der Bestand bleibt auch bei einem späteren Schreibversuch gelöscht.

## Schritte zum Nachstellen

1. Zwei Fensterzustände mit demselben Bestand verwenden. Im Desktop dazu den Hauptcheckout und eine verknüpfte Arbeitskopie mit demselben Git-Anker öffnen. Im ersten die Liste laden und Arbeitsstand A öffnen.
2. Im zweiten A ändern. Im ersten die Antwort auf das Nachlesen von A zurückhalten. Den Ablauf mit einer zurückgehaltenen Antwort auf die Liste wiederholen.
3. Im zweiten Fenster den Umfang prüfen und A endgültig löschen. Die Löschmeldung erreicht das erste Fenster. A verschwindet.
4. Die alte Antwort freigeben. Beim Nachlesen erscheinen Titel und Inhalt wieder im Editor und A steht erneut in der Liste. Mit der alten Listenantwort kommt die Zeile zurück.
5. Aus dem wieder sichtbaren Stand einen Entwurf sichern und eine Änderung bestätigen. Nach erneutem Öffnen auch den Bestand prüfen.

## Abnahmekriterien

- [ ] Nach endgültiger Löschung bringt keine ausstehende Antwort den Stand in Liste, Archiv oder Editor zurück. Das gilt für die Bestätigung und die Meldung in einem zweiten Fenster, auch wenn sie in anderer Reihenfolge eintreffen.
  - Prüfung: critical · zwei Fensterzustände, echter SQLite-Bestand, verzögerte Antworten auf Liste, Lesen und Schreiben · manual
- [ ] Gesicherte und offene Entwürfe, Verknüpfungen und die Löschfrage bleiben entfernt. Auch beim Übernehmen eines Entwurfs und beim Schließen kehrt nichts zurück.
  - Prüfung: critical · Sicherung, Übernahme, Bestätigung und Laden der Entwürfe gezielt aufhalten · manual
- [ ] Nachträgliches Sichern oder Bestätigen legt die Akte nicht neu an. Erneutes Öffnen findet sie nicht. Die Löschung gibt keinen Inhalt und keine Rechte wieder frei.
  - Prüfung: critical · Schreiben gegen den echten Bestand nach Löschung, neu lesen und Liste prüfen · manual
- [ ] Abbruch und abgewiesenes Löschen lassen ausstehende Antworten gültig. Andere Stände bleiben nutzbar. Das Fenster liest nicht in einer Schleife nach.
  - Prüfung: standard · Abbruch, geänderter Umfang, Wechsel des Stands und Zählen der Anfragen · manual

## Comments

- 28.12.2026, Codex 2. Beim Prüfen von 121 entdeckt. Auf `54ad9e6029` unter Linux beide Wege je zweimal einzeln nachgestellt. Die Probe meldet `AssertionError [ERR_ASSERTION]: Deleted context reappeared in list`. SQLite antwortet bereits mit `not-found`. Die frühere Antwort übergeht das Aufräumen in `work-context-deletion.ts`, weil `show` und `load` in `work-contexts.ts` nur die Revision noch vorhandener Einträge vergleichen können.
- Die unabhängige Gegenprobe auf demselben Stand nutzte zwei SQLite-Verbindungen. Nachträgliches Sichern und Bestätigen, die Wiederholung der früheren Vorgänge und ein Neustart brachten die Akte nicht zurück. Der Bestand wies die Versuche mit `not-found` ab. Auch der ursprüngliche Eintrag fehlte weiterhin in `contexts`, `drafts`, `entries`, `revisions` und `operations`.
- Bevor eine Antwort einen Stand in Liste, Editor oder Löschfrage einträgt, prüft das Fenster, ob die Löschmeldung oder die erfolgreiche Bestätigung ihre Marke entfernt hat. Listen, Archiv und Anlegen kennen die betroffenen IDs erst aus der Antwort. Sie berücksichtigen Löschungen bis zum Ende ihrer Anfrage. Ein abgelehnter oder abgebrochener Löschversuch entwertet nichts.
- Beim Prüfen der lokalen Löschbestätigung scheiterte die Kopie der Eingabe mit `structuredClone` in zwei Einzelproben. Das Fenster meldete `storage`. Der bestätigte Umfang geht jetzt ohne Vue-Proxy an den unveränderten Vertrag. Die Gegenprobe gelang.
- Unter Linux 19 Abläufe aus `work-context-deletion.late.node.test.ts` mit einem lokalen Node-Lader, Pinia, SQLite und nachgebildeter Nachrichtenfolge bestanden. Ein Lauf erreichte beim ersten Fall die lokale Wartefrist der Probe. Einzeln und im nächsten Gesamtlauf bestanden. Der reguläre Testlauf, die App und andere Plattformen sind damit noch offen.
- Die unabhängige Prüfung auf `608de1d3cd` fand zwei weitere Wege. Die Worktree-Ansicht erhielt nach dem Löschen noch eine ältere Liste von Zuordnungen. Im Chat ersetzten eine frühere Liste und eine alte Vorschau den Hinweis auf das entfernte Ziel durch den früheren Anhang. Der Bestand lehnte die Verwendung mit `not-found` ab. Beide Abläufe scheiterten auch einzeln mit zwei SQLite-Verbindungen. Die beiden Listen nehmen verspätete Antworten jetzt nur für noch vorhandene Stände an. Dem Chat bleibt der Hinweis auf das entfernte Ziel, bis eine aktuelle Antwort vorliegt.
- Für den Versand zählt der Stand unmittelbar vor dem Start. Geht das Ziel nach der Wahl beim Öffnen einer PR-Session verloren, bleibt der Auftrag als Entwurf stehen. Hinzu kommen verspätete Antworten bei der Zuordnung, der Auswahl von Quellen und den daraus abgeleiteten Dokumenten. Eine Quelle oder Ableitung verschwindet sofort, bis der Bestand gegebenenfalls eine eigenständig freigegebene Fassung liefert.
- Die Gegenprüfung umfasst die Übergabe an einen neuen Chat. Das Fenster entfernt den gelöschten Grundtext und verwirft verspätete Antworten. Den persönlichen Start ohne Anhang hält [123](123-persoenlicher-start-waehrend-einer-loeschung.md) als eigene offene Frage fest.
- Löscht ein anderes Fenster während der Übergabe einen unbeteiligten Stand, prüft das Fenster die Bindung an der letzten geladenen Liste. Scheitert das Nachlesen oder bleibt die Antwort aus, zeigt es den ungeklärten Stand an. Die eigene Eingabe bleibt erhalten.
- Bei der Wiederholung nach einer Löschung oder einer ungeklärten Bindung öffnete „Ohne Arbeitsstand“ einen zweiten Chat. Unter Linux riefen beide Fälle auch einzeln zweimal `native.open` auf. Die Wiederholung bleibt jetzt beim geöffneten Chat. Vor dem ersten Öffnen ist eine Übergabe ohne Arbeitsstand weiter möglich. In `native-continuation.test.ts` bestanden anschließend alle 26 Fälle mit nachgebildeten Fensterereignissen.
- Beim erneuten Binden konnte nach der Wahl A, B und wieder A das Schreibziel B bleiben. Nach einer abgelehnten ersten Zuordnung fehlte beim erneuten Klick die zweite Anfrage. Beide Dialogtests unter Linux scheiterten auch einzeln mit nachgebildeten Antworten. Beim neuen Chat zählt jetzt die nachgelesene Zuordnung unmittelbar vor der Bindung. „Neu prüfen“ bei einer bestehenden Übergabe ändert das Schreibziel weiterhin nicht.
- Bei einer Rückwahl konnten zwei überlappende Listen das alte Schreibziel als gültig erscheinen lassen. Der Dialog band den Text zweimal. Der PR-Auftrag startete trotz noch ungeklärtem Ziel. Beide Tests zeigten den Fehler unter Linux auch einzeln. Der Dialog liest die Zuordnung vor dem erneuten Binden nach. Der PR-Auftrag prüft die Wahl vor dem Versand. Eine noch ausstehende neuere Liste gibt beides nicht frei.
- Der Komponententest für die erfolgreiche Wiederholung setzte das Ziel nur in der Anzeige. Die nachgebildete Sitzungsliste enthielt weiterhin nur den Quellchat. Nach der neuen Prüfung unterblieb die Bindung auch im Einzeltest. Der Test beantwortet jetzt die reguläre Abfrage mit beiden Chats und prüft auf genau eine Bindung ohne erneute Zuordnung.

### Nachprüfung der Entwurfswahl am 30. Dezember 2026

- Die Nachprüfung betrifft die Übergabe aus dem Chat. Während für den wartenden Auftrag A die Startbestätigung fehlt, kann der Nutzer den Auftrag zu B ändern. Traf die Bestätigung für A danach ein, konnte sie auch B aus der Warteschlange entfernen. Bei einem wiederhergestellten Entwurf mit derselben Kennung konnte die Bestätigung sogar für den geänderten Anhang gelten.
- Seit `29dc95aae2` auf `c80d8ae56e` behält jede gesicherte Änderung eine eigene Kennung. Eine späte Bestätigung gilt nur für die zugehörige Eingabe. Trifft eine frühere Bestätigung auf eine abweichende gespeicherte Fassung, bleibt diese nach der Übernahme pausiert. Der Nutzer startet sie ausdrücklich. Die Tests bilden zwei Fensterzustände mit demselben Bestand nach.
- Bei Anhängen oder Verweisen vergleicht der Hauptprozess den Auftrag vor dem Ergänzen von Quellen und Grundkontext. Die Startbelege stehen je Chat neben dem Verlauf. Die Zuordnung setzt dieselbe Auftragskennung und Absendezeit voraus. Eine ältere gemeinsame Belegdatei wird beim Lesen berücksichtigt. Das Chatformat und das SQLite-Schema bleiben unverändert.
- Vor der Übergabe an den Anbieter blieb bei einem Speicherfehler und einmalig belegter Datenbank der ungesendete Grundkontext gesperrt. In `5ed2b17162` scheiterten die sofortige Wiederholung und der Versuch nach erneutem Öffnen auch einzeln. `e65d9c540f` wiederholt nur die Rücknahme einer sicher ungesendeten Auswahl bei `busy`, und zwar einmal. Bei zweimaligem `busy` bleibt die Auswahl zunächst gesperrt, es wurde nichts gesendet und der Grundtext bleibt im Arbeitsstand erhalten. Bei ungewisser Übergabe wird die Rücknahme nie wiederholt.
- Nach der Übergabe konnte ein unlesbarer oder widersprüchlicher Beleg denselben Grundkontext bei einem weiteren Klick erneut an den Anbieter schicken. In `7f11d2d6a0` ergaben beide Einzelproben zwei Aufrufe. Seit `b6103aa2f5` meldet die Sicherung in diesem Fall `storage`. Die Verwendung gilt als `unclear`, der Grundkontext bleibt verbraucht.
- Zwei widersprüchliche Belege derselben Runde bestätigten nach dem Öffnen je nach Reihenfolge unterschiedliche Eingaben. In `1facf67980` scheiterten beide Anordnungen zusammen und einzeln. In `5b55ae6234` müssen alle passenden Belege übereinstimmen. Identische Doppelungen bleiben gültig. Die Datei mit dem Widerspruch bleibt unverändert.
- Die Widerspruchsprüfung gilt auch vor dem erneuten Öffnen. Ohne sie bekam im laufenden Chat die tatsächlich gestartete Eingabe weiter eine Bestätigung, während nach dem Laden keine der beiden Eingaben bestätigt wurde. Beide Gegenproben auf dem Stand von `5b55ae6234` scheiterten auch einzeln. Der Anbieter startete jeweils nur einmal. `29540ff7ff` sperrte die Bestätigung bei einem eigenen Beleg. Für eine ältere Textrunde ohne eigenen Beleg reichte das nicht. Die Bestätigung kam noch vor der Reparatur und nach einer gescheiterten Journalsicherung. Beide Fälle in `ae0278b9db` scheiterten auch einzeln.
- `06e2a90a01` merkt im laufenden Chat den Auftrag und die Absendezeit bei einem Widerspruch. Andere Runden bleiben prüfbar. Die Sperre steht nur im Hauptspeicher und fällt nach erfolgreichem Abgleich und Sicherung des Verlaufs weg. Das gespeicherte Format bleibt unverändert.
- Bei `5b55ae6234` meldete `npm run quality:change` in zwei Läufen denselben neuen Befund in `native-turns.ts` für `send` (`cognitive_crap`, kognitiv 17). Seit `53acd9f1b1` wertet eine eigene Funktion das Ergebnis nach der Annahme durch den Anbieter aus.
- Unter Linux bestanden auf `29dc95aae2` zwei Testgruppen mit 68 und 70 Fällen. Auf `f2e8931562` bestanden nach der Typkorrektur 46 weitere Prüfungen. ESLint beanstandete zweimal 452 gezählte Zeilen in `NativeQueue.test.ts` bei einer Grenze von 450. `dfc9786c28` lagert den Gesprächsaufbau aus und erhält alle 91 Prüfaufrufe. Die Pushprüfung bestand danach. Auf `5b55ae6234` bestanden alle 96 Fälle der sieben gezielt geprüften Dateien. Auf `e47ee84ac5` bestanden 99 Fälle. Auf `06e2a90a01` bestanden alle 130 Fälle in zehn Dateien, darunter Journal, Chatformat, Übergabe und Wiederholung der Aufträge. Die Gruppen überschneiden sich.
- Die Gegenproben nutzen einen Testanbieter. Im Versuch mit zweimaligem `busy` wurden die Vormerkung, beide erneuten Startversuche und die Zahl der Anbieteraufrufe geprüft. Eine gesonderte Sicherung des Chatentwurfs über einen Neustart war kein Teil dieser Probe. Die kurz belegte Datenbank wird am Aufruf von `settleContext` nachgebildet. Die vorläufige Freigabe und das Wiederöffnen bei zweimaligem `busy` bleiben für `native-agent-sessions/140` zu prüfen. Die getrennte Abrechnung bei Wissensquellen und Fortsetzungen folgt in `native-agent-sessions/141`. Der Entzug einer Berechtigung vor dem Anbieterstart betrifft `native-agent-sessions/123`. Die Grenze von 50 Verweisen ist Gegenstand von `native-agent-sessions/127`. Die Abnahme dieses Tickets steht aus.
