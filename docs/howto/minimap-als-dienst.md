# Minimap als Nutzerdienst unter Linux

Starte Minimap unter deinem normalen Benutzerkonto. Der Dienst und das Fenster teilen sich das Profil. Beende eine bereits laufende Instanz vor dem ersten Start des Dienstes.

Startet der Dienst vor der Anmeldung an der grafischen Oberfläche ohne Anzeige, kann dieser Kern auch nach der Anmeldung kein Fenster öffnen.

## Unit einrichten

Speichere diese Datei unter `~/.config/systemd/user/minimap.service`. Passe den Pfad an die Installation an. Das Beispiel nimmt ein entpacktes Linux-Paket unter `~/Minimap` an.

```ini
[Unit]
Description=Minimap ohne Fenster

[Service]
Type=exec
ExecStart=%h/Minimap/resources/bin/minimap serve
KillMode=mixed

[Install]
WantedBy=default.target
```

```sh
systemctl --user daemon-reload
systemctl --user enable --now minimap.service
systemctl --user status minimap.service
journalctl --user -u minimap.service
```

Zum Anhalten dient `systemctl --user stop minimap.service`. Sichere vorher deine Änderungen. Der Dienst beendet auch laufende Arbeit. Ein gewöhnliches `minimap stop` bleibt eine Bitte. Mit `systemctl --user disable --now minimap.service` entfernst du den automatischen Start.

## Warum der direkte Start wichtig ist

Ab systemd 248 vergleicht die CLI `SYSTEMD_EXEC_PID` mit ihrer Prozessnummer. In einem Startskript muss `exec` die Shell ersetzen. Ein Skript ohne `exec` oder eine zusätzliche Shell wie `dash -c` kann die Erkennung verhindern. In einer interaktiven Shell, die selbst als Dienst gestartet wurde, kann ein ausdrückliches `exec` die Prozessnummer des Dienstes übernehmen.

`KillMode=mixed` gibt der CLI Zeit, dem Kern das Ende mitzuteilen. Die Vorgabe `control-group` beendet gleichzeitig Hilfsprozesse von Chromium und Prozesse der Sessions. Dann kann Minimap mit Fehler abbrechen und die Datei der Tür zurücklassen. Beim Abmelden können auch die Anzeige oder der Sitzungsbus vor dem Abbau verschwinden. Der nächste Start ersetzt die alte Datei. Beim Herunterfahren begrenzt logind den Aufschub. Im Versuch waren es etwa fünf Sekunden.

[Entscheidung und Messung](../adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md)
