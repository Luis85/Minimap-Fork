# 01: Version des Delivery Systems im laufenden Team zeigen

**What to build:** Kanal und Team-Skill nennen die Version aus `.minimap/delivery-system.md`, und eine Session mit einem älteren Kanal-Befehl erfährt es beim Lesen.

**Type:** task

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md) · Entscheidungen D1, D4

**Anlass:** Am 28.12. bekam der Kanal `koordination` beim Eintragen einer Rolle einen neuen Befehl (`8896b77baf` statt `955bbb9687`), Startprompt und Branch stimmen überein. Sessions, die sich vorher angemeldet hatten, benutzen aber den alten weiter und erfahren es nicht. Weder `kanal.json` noch Aufträge tragen eine Version.

**Wo:** `.claude/skills/session-channel/` (`channel.mjs`, Vorlagen), `.claude/skills/product-team/` (`team.mjs`, `templates/AUFTRAG.md`), Tests `tests/unit/scripts/session-channel.platform.test.ts` und `product-team.platform.test.ts`.

**Grenzen:** Kein Zwang zum Umstieg und kein Nachladen von selbst: Ein neuer Befehl kommt weiter nur über den geprüften Startprompt des Nutzers. Ein Kanal ohne Version läuft weiter.

## Abnahmekriterien

- [ ] `einrichten` und `erweitern` schreiben die Version in `kanal.json`; fehlt `.minimap/delivery-system.md`, bleibt das Feld weg und der Befehl läuft.
  - Prüfung: standard · Test mit und ohne Datei · manual
- [ ] `anmelden` und `lesen` nennen die Version des Kanals in einer Zeile.
  - Prüfung: standard · Test der Ausgabe · manual
- [ ] Weicht der eigene Befehl von dem auf dem Branch ab, sagt `lesen` das in einem Satz und nennt den Startprompt als Weg.
  - Prüfung: review · Test mit zwei Fassungen des Befehls · manual
- [ ] Jeder Auftrag aus `product-team` nennt die Version.
  - Prüfung: standard · Test der erzeugten Aufträge · manual
- [ ] Ein Kanal, der ohne Version angelegt wurde, lässt sich weiter lesen und beschreiben.
  - Prüfung: critical · Test mit einer `kanal.json` von heute · manual

## Comments
