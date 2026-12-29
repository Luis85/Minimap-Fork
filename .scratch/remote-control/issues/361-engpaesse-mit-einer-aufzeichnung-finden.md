# 361: Engpässe mit einer Aufzeichnung finden

**What to build:** Mensch und Agent starten in der laufenden App eine Aufzeichnung, benutzen die App und bekommen danach eine Rangliste: welche Vorgänge die meiste Zeit kosten, wie oft sie laufen und in welchem Schritt die Zeit vergeht.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-139 · Verwandt: 313, 350 und 359 (brauchen diese Zahlen), 297 (lange Vorgänge), 343 (Messwerte je Turn), 362 (Vergleich), systemmonitor/05, 06 und 10

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · [Diagnostik](../../systemmonitor/specs/diagnostik.md)

## Anlass

„Performance Messungen/Tracing müssen einfacher möglich sein um Bottlenecks einfacher identifizieren und beheben zu können. Das muss noch auf der fastlane rein“ (28.12.2026)

**Nutzen:** Eine zähe Stelle lässt sich in Minuten einem Vorgang zuordnen. Danach ist belegt, ob eine Behebung gewirkt hat.

**Annahme:** „Fastlane“ heißt hier: mit Vorrang vor den übrigen Wünschen. Gemeint ist nicht die Fastlane der Workflows.

## Befund

**Belegt** (gelesen auf `feature/idee-bis-backlog`, 28.12.2026):

- `src/main/diagnostics/trace-store.ts` und `operation-trace.ts` können Abläufe mit Schritten, Dauer und Ausgang festhalten. Der Katalog im Kern kennt nur `system-monitor` und `app: start`. Der Speicher hält 256 Proben. Erweiterungen haben einen eigenen Weg (`extension-traces.ts`).
- `src/main/diagnostics/main-thread.ts` (#407) schreibt ins Protokoll, wenn der Hauptprozess länger als eine Sekunde nicht reagiert, mit den laufenden Vorgängen. Viele kurze Vorgänge, die zusammen bremsen, erscheinen dort nicht.
- Der Router, das Tor der Agenten-API und der Zusammenbau geben ihren Vorgängen seit #407 Namen. Diese Stellen eignen sich als Messpunkte.
- `timeOperation` (`src/shared/util/timing.ts`) wird nur an gut einem Dutzend Stellen benutzt.

**Vermutet:** Der Weg einer Anfrage vom Handy bis zur Antwort ist nirgends als ein Ablauf zu sehen. Das ist beim Planen zu prüfen.

## Vorschlag

Vorhandenes erweitern statt einer zweiten Messung daneben:

1. Aufzeichnung starten und beenden: im Systemmonitor und als Operation der Agenten-API. Sie endet auch von selbst nach einer festen Zeit.
2. Gemessen wird an den Stellen, die schon Namen haben: Router, Agenten-API, Anfragen vom Handy, Zusammenbau. Dazu Aufrufe von Git und GitHub als Schritte.
3. Das Ergebnis fasst je Vorgang laufend zusammen, statt jede Probe zu behalten. So reicht wenig Speicher.

Fortlaufende Verläufe, Vergleiche und Warnungen gehören nicht dazu (362). Ein Export über das Netz bleibt ausgeschlossen.

## Abnahmekriterien

- [ ] Eine Aufzeichnung lässt sich ohne Neustart der App im Systemmonitor starten und beenden. Nach höchstens zehn Minuten endet sie von selbst.
  - Prüfung: review · Starten, einen Chat und das Backlog öffnen, beenden: Das Ergebnis steht da · Nutzer
- [ ] Ein Agent kann über die Agenten-API eine Aufzeichnung starten, beenden und das Ergebnis lesen.
  - Prüfung: critical · Test je Operation mit passender und zu niedriger Zugriffsstufe; eine andere Umgebung erhält keine Projektdetails · standard
- [ ] Das Ergebnis ordnet die Vorgänge nach Gesamtzeit und nennt je Vorgang Anzahl, Summe, Median, 90-%-Wert, längsten Lauf und Fehler.
  - Prüfung: standard · Test mit kontrollierter Uhr und bekannten Dauern · standard
- [ ] Zu einem Vorgang sind die Schritte mit ihrem Anteil zu sehen, auch parallele. Wartezeit auf Git, GitHub oder den Anbieter ist von der Zeit in der App getrennt.
  - Prüfung: review · Ein künstlich verzögerter Git-Aufruf erscheint als der teuerste Schritt · standard
- [ ] Eine Anfrage vom Handy ist vom Eingang am Rechner bis zur Antwort ein Ablauf. Die Zeit, die das Handy selbst gemessen hat, steht daneben, ohne die Uhren beider Geräte zu verrechnen.
  - Prüfung: review · Backlog am Handy öffnen und den Ablauf im Ergebnis finden · Nutzer
- [ ] Stillstände des Hauptprozesses während der Aufzeichnung stehen mit Dauer und laufenden Vorgängen im Ergebnis. Zeit ohne Namen ist als solche ausgewiesen.
  - Prüfung: standard · Test mit einem absichtlich belegten Hauptprozess · standard
- [ ] Das Ergebnis enthält nur Namen aus dem Code, Zahlen und Ausgänge: keine Prompts, Antworten, Pfade, Projekt- oder Branchnamen und keine Fehlertexte. Es bleibt auf dem Rechner.
  - Prüfung: critical · Test mit auffälligen Werten in Eingaben und Fehlern, die im Ergebnis nicht vorkommen dürfen · standard
- [ ] Ohne Aufzeichnung ist die Last nicht messbar höher als vorher. Mit Aufzeichnung ist der Mehraufwand gemessen und im Ergebnis des Tickets genannt. Der Speicher ist begrenzt, Verworfenes wird gezählt.
  - Prüfung: critical · Vergleichsmessung aus und an, dazu ein Test der Obergrenze · standard
- [ ] 350 oder 359 ist einmal mit dieser Aufzeichnung gemessen, und die Rangliste steht dort als Beleg.
  - Prüfung: review · Kommentar mit Zahlen im jeweiligen Ticket · manual
- [ ] Die Anleitung beschreibt in wenigen Schritten, wie man misst und einen neuen Vorgang messbar macht.
  - Prüfung: standard · `docs/howto` · manual

## Comments

- 28.12.2026, Feedback: angelegt aus FB-139. Der Code wurde nur gelesen, gemessen wurde nichts.
- 28.12.2026, Projektleitung: Freigegeben, zuerst die kleine Fassung für #372: Aufzeichnung und Rangliste über die Agenten-API, Umfang in `projektleitung.md`. Ansicht im Systemmonitor, Schritte, Zeit des Handys und Anleitung folgen nach dem Merge.
