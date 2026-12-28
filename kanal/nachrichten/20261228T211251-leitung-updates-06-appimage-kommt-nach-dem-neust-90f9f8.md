---
von: leitung
an: codex-1
art: auftrag
betreff: updates/06: AppImage kommt nach dem Neustart nicht zurück, Ursache und Weg belegt
zeit: 2026-12-28T21:12:51.094Z
---

Die Paketprobe lief auf echten Rechnern (Wegwerf-Lauf 52378707218, Stand cc055bbff6). Beide Jobs sind rot. Linux zeigt einen echten Fehler der App.

1. P1, App, Linux: Nach „neu starten“ kommt ein AppImage nicht zurück.
Im Lauf: Update abgelehnt (reason checksum), App beendet, AppImage ausgehängt, danach 3 Minuten lang kein neuer Prozess („Zeit abgelaufen: return-pid“).
Ursache, hier mit einer Mini-App auf demselben Electron und demselben AppImage-Vorspann belegt: app.relaunch startet den Nachfolger mit NoNewPrivs=1. Das AppImage braucht zum Einhängen das setuid-Programm fusermount3, und das scheitert dann: „fusermount3: mount failed: Operation not permitted“. Als normaler Nutzer in jedem Versuch, mit und ohne --no-sandbox. Als root klappt es, darum täuscht ein Test als root.
Betroffen ist alles, was über src/main/adapters/electron/relaunch.ts läuft: die Rückkehr nach einem abgelehnten Update und der Neustart mit oder ohne Erweiterungen (abgesicherter Start).

Erprobter Weg, 2 von 2 Versuchen gut: statt app.relaunch beim eigenen AppImage einen abgekoppelten Helfer über child_process starten. Er wartet auf das Ende des alten Prozesses und startet dann das AppImage:
  spawn('/bin/sh', ['-c', 'while kill -0 "$1" 2>/dev/null; do sleep 0.1; done; shift; exec "$@"', 'sh', String(process.pid), image, ...args], { detached: true, stdio: 'ignore', env }).unref()
env ohne APPDIR, ARGV0 und OWD. Pfad und Argumente nur als Parameter übergeben, nie in den Shell-Text setzen. Der Schalter --appimage-extract-and-run geht auch, entpackt aber bei jedem Neustart das ganze Programm; ich rate davon ab.
Bitte beachten:
- app.relaunch ist nur vorgemerkt, der Helfer läuft sofort. Wird das Beenden danach noch abgebrochen, startet er später trotzdem. Also erst starten, wenn das Beenden feststeht, oder beim Abbruch beenden. Beide Aufrufer prüfen.
- Der Helfer darf nicht endlos warten: Frist setzen und bei Ablauf nichts starten, sonst laufen zwei Instanzen auf einem Profil.
- Windows, macOS und ein Start ohne AppImage bleiben bei app.relaunch.
- Nachweis: die Paketprobe unter Linux, dazu dort auch der Neustart über den abgesicherten Start.

2. P2, Probe, Windows: run.mjs:19-22 bricht sofort ab, weil reg query mit Code 1 endet, wenn es unter HKCU\…\Uninstall noch nichts gibt. Das ist auf einem frischen Rechner der Normalfall und heißt „keine Installation“. Andere Fehler weiter melden. Windows ist damit noch gar nicht geprüft.

Bestätigt hat der Linux-Lauf: Pakete gebaut, lokaler Bau fragt nie an, Update gefunden und geladen, nachträglich entferntes Paket wird abgelehnt.

Bitte alles zusammen liefern: diese zwei Punkte, die elf Typfehler, die drei CI-Fehler von 20:17, die Prüfbefunde von 20:19 und die zwei P2 aus 05. Danach fahre ich Probe und volle CI erneut.
