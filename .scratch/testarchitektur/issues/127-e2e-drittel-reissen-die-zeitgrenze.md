# 127: E2E-Teile unter Windows und macOS reißen die Zeitgrenze

**What to build:** Kein Teil der E2E-Suite endet an der Zeitgrenze, und ein gescheiterter Fall steht auch dann im Protokoll, wenn ein Lauf abgebrochen wird.

**Type:** bug

**Status:** ready-for-agent

## Befund

- Windows 3/3: derselbe Schritt dauerte auf dem Branch des Hauptprojekts #472 669 s, dann 699 s, dann Abbruch bei 727 s. Die Grenze ist 12 Minuten (`.github/workflows/electron-e2e-plattform.yml`). Im abgebrochenen Lauf 53211941754, Job 164787930614, war kein Fall rot; zwei von 116 liefen nicht mehr.
- macOS 3/3: Nachtlauf 53228305525 auf `cf634144f8`, 113 von 116 grün, dann Abbruch. Ebenso Lauf 53249304625, Windows 3/3.
- Playwright schreibt die Fehlermeldungen erst am Ende. Im Job 164788587033 war deshalb nicht zu sehen, an welchem Schritt ein roter Fall scheiterte.

## Weg

Neu aufteilen, nicht die Grenze anheben (Wunsch des Delivery Managers). Die Zeiten in `tests/e2e/timings.json` stammen aus Linux; die Teile sind dort gleich lang und hier nicht.

## Abnahmekriterien

- [ ] Jeder Teil hat unter Windows und macOS in drei Läufen nacheinander mindestens zwei Minuten Abstand zur Grenze. Die Grenze bleibt, und kein Fall fällt weg.
  - Prüfung: critical · drei CI-Läufe, Zahl der Fälle vorher und nachher
- [ ] Ein gescheiterter Fall steht mit Meldung und Schritt im Protokoll, sobald er endet, auch wenn der Lauf danach abgebrochen wird.
  - Prüfung: critical · Probelauf mit einem roten Fall und Abbruch
- [ ] Unter Linux ändert sich die Dauer des längsten Teils höchstens um eine Minute.
  - Prüfung: standard · CI-Lauf

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02: Dasselbe bei den Unit-Tests eines Entwurfs: „Betroffene Unit-Tests (Linux, 1/2)“ endete im Fork-Lauf 53259777889 nach 20 Minuten ohne einen roten Test, der zweite Teil brauchte 12. Der zweite Anlauf endete genauso. Fork #56 verteilt große Entwürfe auf drei Teile; hier bleibt nur die E2E-Suite.
