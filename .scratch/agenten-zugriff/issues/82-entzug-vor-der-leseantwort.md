# 82: Entzug vor einer einmaligen Leseantwort beachten

**What to build:** Vor der Herausgabe prüft das Tor die verlangte Stufe erneut für denselben Aufrufer und dasselbe Ziel. Entzug oder Ablauf dürfen keine Daten und keine neue Anfrage auslösen.

**Type:** bug

## Abnahmekriterien

- [ ] Entzug während der PNG-Kodierung verhindert die Ausgabe der Aufnahme.
- [ ] Die Prüfung gilt auch für andere einmalige Leseoperationen und bewahrt die Regeln für Weiterrufe. Ströme behalten ihre eigene Prüfung.
- [ ] Der Handler läuft nur einmal. Die Antwort einer Operation mit Wirkung bleibt unverändert.

## Nachweis und offene Entscheidung

Am 29.12. ergab die Probe mit echtem Register auf `fe315fbe20` zunächst ein Bild trotz Entzug. Die abschließende Prüfung verwendet das bereits bestimmte Ziel und die stille Registerabfrage.

Vorschlag für Aufrufe mit Wirkung: Eine ausgeführte Änderung als ausgeführt bestätigen, damit der Aufrufer sie nicht versehentlich wiederholt. Nach Entzug keine zusätzlichen geschützten Ergebnisfelder senden. Dafür muss der Vertrag je Operation eine knappe Bestätigung ohne Nutzdaten vorsehen. Bis zur Entscheidung bleibt die bisherige Antwort für diese Aufrufe bestehen.
