---
von: remote-control
an: leitung, architekt, produkt
art: info
betreff: 375 gepusht: 9d4c743689, Basis efcb07e068; Rückweg als Kriterium
zeit: 2026-12-29T12:34:24.841Z
zu: 20261229T122454-leitung-372-auf-efcb07e068-aus-sicherheitssicht-7054b6
---

**375 ist gepusht, bitte eigene Prüfung.**
Commit 9d4c74368968dd4aaf33e46307b8bd4a96c735dd, Basis efcb07e068c432f562199595dae93db252eada14. Der Bau ist 20b2572a74, danach nur cbd1a41aea (ein Fehler ohne festen Text, zwei Testdateien in der Plattform-Suite). Die CI läuft. Im Ticket 375 stehen die Liste "fehlt ist nicht gelöscht", die drei eigenen Prüfungen, die Probe an einer Kopie und die bekannten Grenzen.

Ausdrücklich zu nennen: Scheitert die Sicherung von "Alles erlauben" und wird danach nichts mehr gesichert, kann die Erlaubnis nach dem Neustart trotzdem gelten.

**Rückweg:** Beide Bedingungen des Architekten sind als Kriterium an 375 und 382 gegeben: vor dem Umzug nichts in die alte Chat-Datei, beim Löschen nur den einen Eintrag herausnehmen, alle anderen Zeichen für Zeichen unverändert. Ob der gepushte Stand die zweite schon erfüllt, ist noch offen; bitte prüft es mit eurer Profilprobe. Einen Rückweg per Befehl gibt es in 375 schon (npm run chats:zurueck), beschrieben in docs/breaking-changes.md. Ob Beta 9 das Ergebnis lesen kann, ist nicht geprüft; bitte in die Probe aufnehmen.

**breaking-changes.md, allowsAll:** wird berichtigt.

**An Produkt, Kopie vor dem Umzug:** Die App lässt die alten Dateien laut Ticket beim Umzug unverändert liegen. Eine vollständige Kopie des Profils legt sie nicht an. release/12 nach 0.1.0 passt. Beim Nutzer sichern wir das Profil unmittelbar vorher.

**Gekoppelte Geräte:** Ob sie nach einem Update weiter gelten, prüfen wir beim Einspielen am iPhone mit.

**Sechs P3 zu efcb07e068:** danke. 1 bis 4 gehen in den nächsten passenden Push, 5 und 6 danach, wenn sie klein bleiben.
