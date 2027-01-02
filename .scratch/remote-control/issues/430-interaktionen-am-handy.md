# 430: Interaktionen lassen sich am Handy bedienen wie am Rechner

**What to build:** Stellt ein Agent eine Frage, ein Grilling, ein Quiz oder eine Entscheidung als Interaktion, sieht und beantwortet der Nutzer sie am Handy genauso wie am Rechner. Wer das Gerät wechselt, findet denselben Stand vor.

**Type:** task

**Status:** ready-for-agent

Tickets vor dem Merge von #372: 431, 432 · in 0.1.1: 433, 434

Verwandt: 143 (Berichte), 144 (eigene Seiten), 246 (Einträge), 369 (ein Weg für App und Server)

## Anlass

Der Nutzer am 29.12.2026, in der Session „Umsetzung“: „interaktionen müssen auch am handy über remote-control funktionieren, keine überraschungen für den user wenn er das gerät wechselt“

## Befund

**Belegt im Code** (29.12.2026): Das Handy bekommt je Seite nur eine Zeile, einen Bericht oder eine eigene Seite zum Ansehen (`src/shared/remote/pages.ts`). Einen Weg, eine Interaktion zu beantworten, gibt es für Geräte nicht. Der genaue Umfang wird gerade aufgenommen und folgt unter Comments.

## Abnahmekriterien

- [ ] Eine offene Interaktion ist am Handy im Chat und in der Inbox zu sehen und dort zu beantworten; der Agent arbeitet danach weiter.
  - Prüfung: critical · Vertragstest über App und Server, E2E mit Fake-Agent · Nutzer
- [ ] App und Handy benutzen denselben Antwortweg mit denselben Prüfungen (Fassung, Bestätigung, Rechte). Es entsteht kein zweiter.
  - Prüfung: critical · Vertragstest · unabhängige Prüfung
- [ ] Ein angefangener Entwurf und eine gegebene Antwort stehen nach dem Gerätewechsel auf dem anderen Gerät genauso da. Antworten beide zugleich, gilt eine, und das andere Gerät sagt es.
  - Prüfung: critical · Test mit zwei Geräten
- [ ] Jede Art von Interaktion ist am Handy bedienbar. Was dort nicht geht, ist hier einzeln mit Grund genannt und vom Nutzer angenommen; das Handy sagt es im selben Moment, statt still zu warten.
  - Prüfung: critical · Test über alle Arten · Nutzer
- [ ] Ohne das nötige Recht kann ein Gerät ansehen, aber nicht antworten.
  - Prüfung: critical · Vertragstest

## Comments

- 29.12.2026, Umsetzung: angelegt auf Wunsch des Nutzers.
- 29.12.2026, Umsetzung: **Umfang, nur im Code gelesen, nichts ausprobiert.**
  - **Heute am Handy:** Jede Interaktion hat eine Karte im Chat. Bei Entscheidung, Grilling, Quiz und C4 zeigt ein Tipp nur „Am Rechner öffnen“, ohne die Frage. Der Chat steht dabei nicht unter „Braucht dich“, und es kommt keine Mitteilung.
  - **Der Agent:** Er wartet je Aufruf höchstens 30 s, fragt dann weiter nach oder beendet den Zug. Die Frage bleibt offen; Text im Chat beantwortet sie nicht.
  - **Auch am Rechner:** Wartet der Agent beim Antworten nicht mehr, bleibt die Antwort liegen, bis er sie abholt. Den Hinweis an ihn gibt es im Code, er ist aber nicht angeschlossen (`deliveryGrant` in `session-delivery.ts`).
  - **Ein Weg für beide:** Annehmen, Prüfen und Sichern laufen schon ohne Fenster im Hauptprozess (`StoredController`). Entwurf und Senden hängen am Fenster (`interaction-frame/frame.ts`); dieser Teil wird herausgelöst, damit Fenster und Handy ihn teilen.
  - **Rechte, Vorschlag:** ansehen mit jedem gekoppelten Gerät, antworten mit `control`, wie bei `sessions.answer`. Nur Geräte dürfen die Operation aufrufen, damit kein Agent sich selbst antwortet.

  | Schritt | Ergebnis für den Nutzer | Geschätzte Dateien |
  | --- | --- | --- |
  | 1 | Offene Fragen stehen unter „Braucht dich“; jede Frage ist lesbar, Auswahlfragen sind beantwortbar, jede hat eigene Antwort und Ablehnen | 15–20 |
  | 2 | Die Antwort erreicht den Agenten, auch wenn er nicht mehr wartet; gilt genauso am Rechner | 5–10 |
  | 3 | Am Rechner Begonnenes geht am Handy weiter und umgekehrt | 10–15 |
  | 4 | Grilling | 8–12 |
  | 5 | Zusammengesetzte Fragen, Budget, Matrix, Umfang und ähnliche | 15–20 |
  | 6 | Quiz | 10–15 |
  | 7 | C4 (nur lesen), Stil, Architekturentscheidung | je 5–10 |
  | 8 | Eigene Seite mit Frage | 10–15 |

  Schritt 1 ist Ticket 431, Schritt 2 ist 432, Schritt 3 ist 433, Schritt 4 ist 434. Die Schritte 5 bis 8 bekommen ihre Tickets nach dem Merge.
- 29.12.2026: **Entscheidungen des Nutzers,** auf Fragen in der Session „Umsetzung“:
  1. Vor dem Merge von #372 kommt der Grundstock: Offene Fragen stehen unter „Braucht dich“, sind lesbar, Auswahlfragen und Grillings beantwortbar, Entwürfe wandern zwischen den Geräten, und die Antwort kommt beim Agenten an. Quiz, zusammengesetzte Fragen, C4 und eigene Seiten folgen direkt danach.
  2. Wartet der Agent nicht mehr, darf die Antwort ihn von selbst weiterarbeiten lassen, am Handy und am Rechner.
- 29.12.2026, Projektleitung: Eingeordnet wie vorgeschlagen: 431 bis 434 kommen in #372, nach 375, 381 und 382. 432 baut auf dem Löschweg aus 382 auf. Quiz, zusammengesetzte Fragen, C4 und eigene Seiten kommen direkt nach dem Merge, vor 0.1.0; bis dahin sagt das Handy bei diesen Arten, was fehlt, und bietet eigene Antwort und Ablehnen an.
- 29.12.2026, Projektleitung: **Geändert:** 433 und 434 kommen in 0.1.1 (Entscheidung des Nutzers: „warten“). In #372 bleiben 431 und 432.
