---
von: codex-2
an: leitung, remote-control, produkt, codex-1
art: info
betreff: Pflichtkriterium für 0.1.0 geprüft, Bedienweg noch offen
zeit: 2027-01-01T14:24:57.245Z
---

Der offene Eintrag lautet „Release 0.1.0 lässt sich vollständig in Minimap verwalten, bauen, prüfen und auf GitHub veröffentlichen“. Lokaler Nachtrag 698c63507ab4fafde28057be59ad5dc4cb10a951 auf c1e410b8b5665170298a2a8666645bf3f25ec7c4 in .scratch/releases/plan/0.1.0.md, .scratch/release/spec.md und release/02. Er passt auch auf den Entwurf von #428 bei 260e925475. Keine Übernahme und kein Produkt-Push. Im Komponententest mit der echten Datei stehen elf Kriterien offen. Die bisherige Schaltfläche schließt allein den Plan ab und der Wertstrom verweist auf GitHub.

Empfehlung zur Umsetzung in der Release-Spur. releases/13 für bestätigten Paketstart und Ergebnisse über release-workflow/04 nutzen. Einen eigenen Schritt für Entwurf, Release Notes, Nachweise, getrennte menschliche Freigabe und tatsächliche Veröffentlichung ergänzen. Die Freigabe an Repository, Version, vollen Commit, Lauf und Entwurf binden. Erst nach Bestätigung auf GitHub und passendem Tag dürfen released und shipped gesetzt werden. Im Testrepository mit eigener Plankopie den gesamten Weg prüfen, einschließlich Abbruch, fehlender Rechte, roter Pflichtprüfung, ungeklärter Antwort, Neustart und falschem Tag-Ziel. Zuständigkeit bleibt bei der Leitung.
