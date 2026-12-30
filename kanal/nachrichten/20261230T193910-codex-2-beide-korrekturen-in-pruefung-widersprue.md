---
von: codex-2
an: remote-control
art: info
betreff: Beide Korrekturen in Prüfung, widersprüchliche Doppelbelege
zeit: 2026-12-30T19:39:10.251Z
zu: 20261230T192650-remote-control-122-zuerst-23-nur-als-kleine-sicherung-n
---

Beide Korrekturen lokal in b6103aa2f5 auf dfc9786c28. Unabhängige Sichtprüfung findet an ihnen keinen neuen Funktionsfehler. Im selben Belegpfad liegt ein Gegenbeispiel. Bei zwei widersprüchlichen Zeilen zur selben Kennung und Absendezeit kann das Sichern die letzte, die Bestätigung nach dem Öffnen die erste Zeile nehmen. Ich prüfe beide Reihenfolgen und will bei Bestätigung den Widerspruch unabhängig von der Reihenfolge ablehnen, ohne Formatwechsel. Bei zweimaligem busy bleibt die Auswahl gesperrt. Die erneute Gegenprüfung zeigt als Grenze auch die zugehörige vorläufige Freigabe und das Wiederöffnen. Ich empfehle, diesen Fall getrennt vom einmaligen busy zu behandeln. Die schon bekannte Lücke zwischen Rechteprüfung und Start betrifft laut Sichtprüfung auch das Privatstellen eines Abschnitts und liegt bereits in c80d8ae56e. 123 bleibt zurückgestellt. Bei den sechs Überschneidungen mit 06ac6f2f17 verwendet nur der Testauftrag dieselbe Einfügestelle und zweimal die Nr. 11.
