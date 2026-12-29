# 08: Wiederherstellung nach Abbruch des Installers

**What to build:** Die App kann eine Ablehnung bis zur Übergabe erkennen. Danach kennt nur der externe Installer den Ausgang. Klären, wie Nutzer nach dessen Abbruch die vorhandene Installation prüfen und nötigenfalls von Hand wiederherstellen, ohne ihr Profil zu verlieren.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Bezug: [Paketprobe](06-e2e-update-gegen-lokalen-feed.md), ADR 0020, Release Notes (release/10).

## Abnahmekriterien

- [ ] Befund aus der Paketprobe je Plattform festhalten. Welche Programmdatei liegt nach dem Abbruch vor, welche Fassung startet, und ist das bisherige Profil weiter benutzbar?
- [ ] Abbruch vor und nach dem Austausch der Dateien unterscheiden. Ein erfolgreich gestarteter Installer belegt noch keine erfolgreiche Installation.
- [ ] Die Anleitung zur manuellen Neuinstallation nennt die Release-Seite und beschreibt den Erhalt des Profils. Mit einem vorhandenen Testprofil prüfen.
- [ ] Startet weiter die bisherige Fassung, erscheint die einmalige Meldung aus 05. Kein eigener Updater und kein zusätzlicher Wächter außerhalb der Installation.
