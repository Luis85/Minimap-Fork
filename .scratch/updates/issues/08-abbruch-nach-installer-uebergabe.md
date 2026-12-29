# 08: Wiederherstellung nach Abbruch des Installers

**What to build:** Die App kann eine Ablehnung bis zur Übergabe erkennen. Danach kennt nur der externe Installer den Ausgang. Klären, wie Nutzer nach dessen Abbruch die vorhandene Installation prüfen und nötigenfalls von Hand wiederherstellen, ohne ihr Profil zu verlieren.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Bezug: [Paketprobe](06-e2e-update-gegen-lokalen-feed.md), ADR 0020, Release Notes (release/10).

## Abnahmekriterien

- [x] Befund aus der Paketprobe je Plattform festhalten. Welche Programmdatei liegt nach dem Abbruch vor, welche Fassung startet, und ist das bisherige Profil weiter benutzbar?
- [x] Abbruch vor und nach dem Austausch der Dateien unterscheiden. Ein erfolgreich gestarteter Installer belegt noch keine erfolgreiche Installation.
- [x] Die Anleitung zur manuellen Neuinstallation nennt die Release-Seite und beschreibt den Erhalt des Profils. Mit einem vorhandenen Testprofil prüfen.
- [x] Startet weiter die bisherige Fassung, erscheint die einmalige Meldung aus 05. Kein eigener Updater und kein zusätzlicher Wächter außerhalb der Installation.

### Stand der Prüfung am 29.12.2026

[Anleitung zur Neuinstallation](../../../docs/howto/update-wiederherstellen.md) für dieselbe oder eine neuere Version. Ein Wechsel zu einer älteren Version mit bereits umgezogenem Profil gehört zu release/10.

- Windows vor dem Austausch, [Lauf 52424145085](https://github.com/Luis85/Minimap-Fork/actions/runs/52424145085). Die Paketprobe erreichte den späteren MCP-Schritt. Nach dem kontrollierten Abbruch startete die bisherige Minimap.exe in Version 0.1.1 mit dem bisherigen Testprofil. Der erste Start meldete das verfehlte Update, der zweite nicht mehr. Die Übergabe an NSIS war kein Nachweis der Installation.
- Linux, gleicher Lauf. Ein vor der Installation entferntes Paket ließ das bisherige AppImage samt Testprofil erneut starten. Beim regulären Austausch startete die Zielfassung auch nach verzögertem Beenden. Es gibt keinen externen NSIS-Schritt. Ein Stromausfall während des Dateiaustauschs wurde nicht simuliert.
- Die neue Windows-Probe startet den Test-Installer selbst mit `--updated /S`, bricht nach Kopie und Registrierung vor dem ersten Start ab und prüft das Ergebnis über Exitcode, Markierung und registrierte Version. Anschließend öffnet sie die Zielfassung und installiert sie manuell über den Bestand. Die Linux-Probe ersetzt das AppImage durch die geprüfte Kopie. Beide vergleichen vor dem nächsten Start die Bytes der Einstellungsdatei, der Projektliste und des Profilmarkers. Danach müssen Zielversion und gespeichertes Projekt im Fenster erreichbar sein. Im [Lauf 52437156758](https://github.com/Luis85/Minimap-Fork/actions/runs/52437156758) auf `7f9380ce54` startete nach dem Abbruch unter Windows bereits die neue Minimap.exe 0.1.2. Unter beiden Systemen öffnete Version 0.1.2 das gespeicherte Projekt. Unter Windows war das Archiv vor der Neuinstallation bereits vollständig. Unter Linux wurde die gelöschte Datei ersetzt und mit dem Original verglichen. Der Lauf prüfte noch keine beschädigten Dateien.

Die Probe deckt keinen Abbruch mitten im Kopieren ab. Sie entfernt nach dem kontrollierten Abbruch und dem ersten Start unter Windows gezielt `resources/app.asar`. Die Neuinstallation muss das Archiv in ursprünglicher Größe wiederherstellen. Kontrolldateien im regulären Profil und im Sandbox-Ordner müssen beide Installationsversuche unverändert überstehen. Unter Linux kürzt die Probe die installierte AppImage-Kopie auf null Bytes und vergleicht sie nach dem Ersetzen mit dem vollständigen Paket. Das sind gezielte Schäden an einer Wegwerfinstallation. Sie bilden weder sämtliche möglichen Teilschäden noch einen Stromausfall nach.

Im [Lauf 52440075292](https://github.com/Luis85/Minimap-Fork/actions/runs/52440075292) auf `7768bb53dc` bestanden beide Paketproben. Unter Windows stellte NSIS das entfernte Archiv wieder her. Die Kontrolldateien in Profil und Sandbox-Ordner blieben erhalten. Unter Linux stimmte das zuvor geleerte AppImage nach der Reparatur bytegenau mit dem Paket überein. Beide Systeme öffneten das gespeicherte Projekt mit Version 0.1.2 im bisherigen Profil.
