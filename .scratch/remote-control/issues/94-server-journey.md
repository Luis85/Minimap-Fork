# 94: Server im installierten Paket mit zwei Geräten abnehmen

**What to build:** Ein durchgängiger Test und eine Anleitung belegen Start, Arbeit, Update und Stopp aus Sicht der Person am Rechner und am Handy.

**Type:** task

**Blocked by:** 89, 90, 92, 93

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 2, 3, 4, 5, 6, 7

**Anforderungen:** A1, A2, A3, A4, A5, A6, A7

An die Journey `tests/e2e/jobs/18-vom-handy-weiterarbeiten/` anschließen und `docs/remote-control.md` um den getesteten Aufruf, Rechte, Fehler und Wiederanlauf ergänzen. Nur isolierte Profile und Testprojekte verwenden.

## Abnahmekriterien

- [ ] Ein installiertes Paket startet ohne Desktopfenster. Zwei Testgeräte koppeln, sehen jeweils nur erlaubte Projekte und arbeiten an einer gemeinsamen Session.
  - Prüfung: critical · Auf Windows, macOS und Linux ohne Display beim Linux-Lauf prüfen. Ein ausgeschlossenes Projekt bleibt auch über direkten Abruf verborgen. · manual
- [ ] Bei laufendem Auftrag und offenem Entwurf erfolgt ein Update. Nach Neustart eines Clients existiert genau eine Session. Entzug trennt das zweite Gerät sofort.
  - Prüfung: critical · Den gesamten Ablauf samt Netzverlust und verweigertem Update dokumentieren. · manual
- [ ] Ein sauberer Neustart und der unveränderte Standardbetrieb von `serve` und Desktop sind nachgewiesen. Anleitung und gemessene Ressourcenwerte stimmen mit dem Paket überein.
  - Prüfung: review · Anleitung an frischem Profil nachvollziehen und Abnahme mit dem Messbericht aus 93 abgleichen. · manual

## Comments

Bedienentwurf im [Clickdummy](../prototype/cli-server/README.md). Die Abnahme durch den Nutzer steht aus.
