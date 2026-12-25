# Baubericht: Umbau der Zielarchitektur (#369) und App-Rahmen als Hülle (#357)

Auftrag: [Gemeinsamer Bauauftrag](bauauftrag-umbau-und-rahmen.md). Ein Abschnitt je Meilenstein und je Ausgang.

## Vorflug (25. Dezember 2026)

- **Push:** `MichaelKayos/Minimap` weist Pushes der Cloud-Sitzung mit 403 ab (die Claude GitHub App hat dort keinen Zugriff). Der Nutzer hat entschieden, über den Fork zu gehen: Gesichert wird auf `pr-369/stand` und `pr-357/stand` in `Luis85/Minimap-Fork`.
- **Folge für die CI:** Pushes auf den Fork erreichen #369 und #357 nicht. Es gibt kein `Entwurf grün`, darum bekommt kein Ticket Haken oder die Prüfspalte. Lokale Prüfungen stehen hier als lokale Prüfungen. Wie der Beleg der CI entsteht, entscheidet der Nutzer.
- **Installation:** Node 24 aus `/opt/node24`, voreingestellt ist 22; `npm ci`, 186 Unit-Tests und `npm run check:push` grün.
- **Budget:** 4 Kerne, 15 GB; Electron öffnet ein Fenster unter `xvfb-run`. Höchstens drei Schreiber zugleich.
- **`main`:** Stand `bd8fa8bdc` in beide Branches gemergt. Einziger Konflikt: Ticket 02 des Rahmens, Fassung von `main`.
- **Tore:** #352 liegt in `main`; #351 und #333 sind offen.

## M1

Zahl der CI-Läufe: 0.
