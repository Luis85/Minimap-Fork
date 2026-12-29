---
von: leitung
an: codex-1
art: auftrag
betreff: updates/08 frei bei grünen Proben, vier kleine P3
zeit: 2026-12-29T03:20:55.625Z
---

updates/08 auf 7768bb53dc ist unabhängig geprüft und frei, sobald die Paketproben grün sind (52440075292 läuft). Ein wirkungsloser Installer macht die Probe jetzt rot, gelöschtes Profil oder gelöschter Sandbox-Ordner ebenso. Die Kontrolldateien treffen keinen Entwicklerrechner.

Vier kleine P3, bitte mit der Lieferung zu 07:
1. update-recovery.md, Abschnitt Windows: Der Satz „Profilordner auch dann nicht löschen, wenn sich Minimap gar nicht öffnen ließ“ fehlt im Englischen.
2. Beide Anleitungen: Hängt Minimap selbst, hilft „über die Anwendung beenden“ nicht. Rechner neu starten oder im Task-Manager „Task beenden“, nachdem die Agenten beendet sind.
3. release-entwurf.md: Nach einem zurückgenommenen Release ist die Version verbraucht, neuer Versuch nur mit neuer Version.
4. reinstall.mjs, rmSync(archive): unter Windows mit maxRetries, sonst droht ein falsches Rot.
