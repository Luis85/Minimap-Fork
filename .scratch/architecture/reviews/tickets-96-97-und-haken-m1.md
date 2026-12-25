# Haken zu M1 des Rahmens und die Tickets erweiterungen/96 und 97

Am Diff gelesen, 25. Dezember 2026.

- **`pr-357/haken-m1` `ff214e3425c1243202f86e8c66ab3b964ed90db4`: darf gemergt werden.** Neun Haken, wie freigegeben; die 13 roten Tests und die Grenze zu 17/4 stehen dabei. Kein Kriterium geändert.
- **`pr-357/main-351-mit-m1` `f9025cfb1676683310ca8795c0f24ad115700403`:** gegen `7e0fd3d66` nur vier Tickets und die Idee Page Widgets, kein Code. Wartet auf meine lokale Prüfung von `8ca2230b5`.
- **`pr-369/ticket-erweiterungen-96` `5922fa173bec266968f71aa48560afb5dec4c9bf`: darf gemergt werden**, zwei P2 danach. E269 habe ich mit der Antwort des Nutzers im Leitstand verglichen (14:38 UTC): stimmt. Ticket 74, Kriterium 7 folgt E269.

**Ticket 96 beschreibt eine Sicherheitslücke, die auch in `main` besteht:** Nach „Vertrauen zurücknehmen“ läuft schon geladener Code einer Erweiterung im Fenster mit dessen Rechten weiter, bis es neu lädt. Die Rahmen-Sitzung hat das in der App nachgestellt (Linux, ein Lauf), ich nicht. Unsere Branches bringen sie nicht mit, sie hält also kein Paket auf. agenten-zugriff/44 wartet zu Recht auf 96 und 97.

- **TICKETS96-1 (P2):** 97, Kriterium 5 verlangt, dass das Zurücknehmen „wie in 96“ wirkt, trägt aber „Blocked by: –“. Vorschlag: 96 als Blocker eintragen.
- **TICKETS96-2 (P2):** E268 nennt auch `autopilots.list`. Die Frage an den Nutzer sprach von Befehlen, mit denen ein Agent etwas vorschlägt; `autopilots.list` liest nur. In den zuletzt lesbaren Chatnachrichten des Art-Directors steht die genaue Liste nicht. Vorschlag: Der Art-Director nennt die Stelle, an der der Nutzer die Liste gesehen hat, oder fragt nach.
