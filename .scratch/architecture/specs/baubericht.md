# Baubericht: Umbau der Zielarchitektur (#369) und App-Rahmen als Hülle (#357)

Auftrag: [Gemeinsamer Bauauftrag](bauauftrag-umbau-und-rahmen.md). Ein Abschnitt je Meilenstein und je Ausgang.

## Vorflug (25. Dezember 2026)

- **Push:** `MichaelKayos/Minimap` weist Pushes der Cloud-Sitzung mit 403 ab (die Claude GitHub App hat dort keinen Zugriff). Der Nutzer hat entschieden, über den Fork zu gehen: Gesichert wird auf `pr-369/stand` und `pr-357/stand` in `Luis85/Minimap-Fork`.
- **CI im Fork:** Der Nutzer hat zwei Entwürfe als Prüfstand freigegeben, nur innerhalb von `Luis85/Minimap-Fork`: #2 (Umbau) und #3 (Rahmen). Sie werden nie bereit gesetzt und nie gemergt. `Entwurf grün` dort belegt ein Paket; #369 und #357 selbst haben den Stand noch nicht.
- **Arbeitsweise (Nutzer, 25. Dezember):** Pakete als vertikale Schnitte; Review und Entwicklung laufen parallel, ein Paket im Review hält das nächste nicht auf. Am Ende steht ein Gesamt-Review gegen die Zielarchitektur.
- **Installation:** Node 24 aus `/opt/node24`, voreingestellt ist 22; `npm ci`, 186 Unit-Tests und `npm run check:push` grün.
- **Budget:** 4 Kerne, 15 GB; Electron öffnet ein Fenster unter `xvfb-run`. Höchstens drei Schreiber zugleich.
- **`main`:** Stand `bd8fa8bdc` in beide Branches gemergt. Einziger Konflikt: Ticket 02 des Rahmens, Fassung von `main`.
- **Tore:** #352 liegt in `main`; #351 und #333 sind offen.

## M1

Zahl der CI-Läufe: 2 (je einer pro Prüfstand, Stand von `main` und Doku).

- #3 (Rahmen): `Entwurf grün`.
- #2 (Umbau): rot, ein Fall von 34 (`ordner-oeffnen.e2e.mjs`), ohne Code dieses Umbaus. Ursache ist ein Wettlauf im Gerüst der E2E, der auch auf `main` steckt: Die App startet mit „claude fehlt“, das `beforeAll` von Nordlicht nimmt die Marke weg, und eine Abfrage, die davor scheiterte, galt danach als unerwartet. Behoben in `tests/e2e/support/logged-errors.mjs` mit Unit-Test; der Beleg im Lauf steht aus.
