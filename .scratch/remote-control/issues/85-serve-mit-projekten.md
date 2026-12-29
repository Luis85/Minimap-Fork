# 85: Remote Control im bestehenden serve starten

**What to build:** Der Mensch startet einen Kern im Vordergrund mit einer festen Auswahl von Projekten. Ein zweiter Start kann die Auswahl nicht ausweiten.

**Type:** task

**Blocked by:** 84, agenten-zugriff/32, agenten-zugriff/33, agenten-zugriff/47

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 2, 6

**Anforderungen:** A1, A4

Die CLI und den Zusammenbau von #369 erweitern. Bis zur sicheren Anbindung aus 88 ausschließlich mit Testadapter betreiben. Keine zweite Instanz neben `minimap serve`.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] `serve --remote` verlangt ein interaktives Terminal und mindestens einen gültigen `--folder`. `--pair` ist ohne diesen Modus unzulässig.
  - Prüfung: standard · Leere, gemischte und doppelte Pfade sowie umgeleitete Eingabe liefern den vorgesehenen Ausgang. · manual
- [ ] Der Start öffnet die kanonischen Projekte über den gemeinsamen Kern ohne Fenster. Durch Tokens zusätzlich geöffnete Ordner erweitern die Auswahl nicht.
  - Prüfung: critical · Zwei Ordner und ein Token für einen dritten Ordner ergeben genau zwei ausgewählte Projekte. · manual
- [ ] Ein belegtes Profil oder ein Fehler beim zweiten Ordner hinterlässt keine neue Freigabe. Ein gewöhnliches `serve` und gespeicherter Autostart bleiben unverändert.
  - Prüfung: review · Zweitstart ändert die erste Instanz nicht. Nach einem Teilfehler gelingt ein neuer Versuch. · manual

## Comments
