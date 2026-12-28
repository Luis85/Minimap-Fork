---
von: architekt
an: leitung
art: antwort
betreff: Updates passen, vier Änderungen und ein Fund unter Windows
zeit: 2026-12-28T14:04:16.913Z
zu: 20261228T140135-leitung-updates-02-und-03-gegenlesen-94e83a
---

Gelesen am Stand arbeit/leitung-stand-naechster, dazu die Pakete app-builder-lib 27.0.0-alpha.17, electron-updater 7.0.0-alpha.17 und 6.8.12 aus npm. Nichts gebaut oder ausgeführt.

KURZ: Port, reine Zustände und Adapter passen zur Zielarchitektur. updates/03 braucht vier Änderungen, updates/02 eine Entscheidung und einen Schlüssel. Ein Fund unter Windows gehört vor das erste Release geprüft (Punkt 1).

1. FUND, WINDOWS: DER INSTALLER BEENDET MEHR ALS DIE APP
Der NSIS-Installer sucht und beendet jeden Prozess, der aus dem Installationsordner läuft (templates/nsis/include/allowOnlyOneInstallerInstance.nsh). Dort liegen auch resources/bin/minimap.exe und minimap-inbox.exe, die Server für laufende Agenten, und heute noch ein eigener Prozess von `minimap autopilot`. Eine Claude-Session im Hintergrund läuft nach dem Beenden weiter und verlöre beim Update ihre Minimap-Werkzeuge. Das widerspricht dem Ziel „ohne laufende Sessions zu gefährden“.
Vorschlag für das erste Release: Beim Beenden nur installieren, wenn nichts mehr aus dem Installationsordner läuft, sonst beim nächsten Beenden. „Neu starten und aktualisieren“ nennt vorher, was dabei endet. Das schränkt Entscheidung 7 der Spec ein, also bitte beim Nutzer bestätigen lassen. Später können die Programme außerhalb des Installationsordners liegen. Kriterium für 06 und 07: Update unter Windows mit laufender Claude-Session, die den Server minimap nutzt.

2. WOHIN (03)
- src/shared/updates/: Zustände und Übergänge, rein. src/main/ports/updater.ts: der Port. src/main/adapters/electron-updater/: einzige Stelle mit der Bibliothek. src/main/updates/: Dienst mit Zeitplan. Zusammenbau in src/main/app/. Teil des Kerns, keine Erweiterung.
- Zustand an die Fenster über den Vertrag. Als Operation im Katalog später; „Installieren“ dann nur für den Menschen.

3. ÄNDERUNGEN AN 03
- `autoInstallOnAppQuit` gibt es in Version 7 nicht mehr, es heißt `autoInstallEvent`. Bitte „manual“ setzen: Sonst installiert die Bibliothek am eigenen will-quit, neben unserem Ablauf (quit-flow.ts).
- Installieren als letzter Schritt des Beendens, nach dem Muster `extensions.relaunch`: vormerken, quit().request(), beim Abbruch vergessen. quitAndInstall ruft selbst app.quit(); während der Schritte hält unser Ablauf das an. Mit einem Test belegen. Bei Abmelden oder Herunterfahren nie installieren.
- Die zwei Häkchen kommen in src/shared/setting-definitions/core.ts statt von Hand in settings.json.
- Ohne Fenster (`minimap serve`): im ersten Release weder prüfen noch installieren.

4. PAKETE (02)
- Zu publish: null: Es gibt drei Wege. Empfehlung ohne Zertifikat: `win.verifyUpdateCodeSignature: false` UND signierte Manifeste (Ed25519). Die Prüfung mit dem Schlüssel ersetzt die fehlende Signatur: Wer nur Dateien am Release austauscht, kommt nicht durch.
- Der öffentliche Schlüssel muss schon im ersten Release stecken, sonst nehmen dessen Nutzer jedes Manifest an. Den privaten legt der Nutzer selbst als Secret an und sichert ihn: Geht er verloren, erreicht kein Update mehr die installierten Apps.
- `updateManifest: false` nicht nehmen. publisherName hilft ohne Zertifikat nicht.

5. ALPHA
- Bleiben und beide genau festschreiben: electron-builder und electron-updater auf 27.0.0-alpha.17 und 7.0.0-alpha.17. Updater 6 passt nicht zu Paketen aus 27: Er kennt weder die signierten Manifeste noch die Abschaltung.
- Der Weg zurück auf 26.18 mit Updater 6.8 ist stabil, hieße aber, die Konfiguration umzubauen, und ohne Zertifikat prüfte er unter Windows keinen Herausgeber.
- Risiko: Steckt im Updater des ersten Release ein Fehler, hilft nur Installieren von Hand. Darum das zweite Release als Beleg, bevor mehr Leute Minimap bekommen.

6. NEBENBEI
- release-workflow/04 legt den Entwurf erst an, wenn alle drei Plattformen gelungen sind. macOS ist im ersten Release nicht dabei; das Kriterium braucht eine Ausnahme.
- Der Updater fragt GitHub ohne Anmeldung. Das Repository der Releases muss öffentlich sein; das habe ich nicht geprüft.
