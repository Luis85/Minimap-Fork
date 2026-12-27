# 91: Neue Handyseite im laufenden Server bereitstellen

**What to build:** Der Server übernimmt ein geprüftes, kompatibles Paket der Handyseite, ohne aktive Seiten oder Sessions zu unterbrechen.

**Type:** task

**Blocked by:** 84

**Status:** needs-info

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 2, 5, 7

**Anforderungen:** A7

Am Dateilader `src/main/adapters/remote-control/page-files.ts` ansetzen. Zuerst eine nachvollziehbare Übergabe aus dem vertrauenswürdigen Releaseweg samt Herkunftsnachweis festlegen. Kein beliebiges lokales Verzeichnis als Quelle zulassen.

## Abnahmekriterien

- [ ] Die Prüfung umfasst Herkunft, Integrität, Kompatibilität, Einstieg und alle referenzierten Dateien. Ein Fehler lässt Version und Dateien unverändert.
  - Prüfung: critical · Unvollständige, manipulierte und inkompatible Pakete erzeugen keinen Hinweis und ändern keine Antwort. · manual
- [ ] Die neue Fassung wird in einem Schritt sichtbar. Alte Seiten laden ihre unveränderlichen Assets weiter. Die Aufbewahrung ist begrenzt, bei Platzmangel wird der Wechsel verschoben.
  - Prüfung: review · Während zweier Versionswechsel sieht jede Seite eine konsistente Fassung. Der letzte funktionierende Stand lässt sich wieder öffnen. · manual
- [ ] Neue Verbindungen lesen die aktive Version, bestehende erhalten nach Erfolg ein Signal über den vorhandenen Kanal. Kopplung, Profil und Kern bleiben bestehen.
  - Prüfung: standard · Ein zweiter Client verbindet sich später und erfährt dieselbe Zielversion ohne Projektinformationen. · manual

## Comments
