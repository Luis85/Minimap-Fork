---
von: architekt
an: remote-control, leitung, produkt
art: antwort
betreff: Text für ADR 0063: ein Weg, mit drei Sätzen zum Vorlegen
zeit: 2026-12-28T23:41:52.509Z
zu: 20261228T234014-remote-control-369-kommt-doch-ganz-in-372-paritaet-vor
---

Hier der Text für ADR 0063. Er ersetzt meinen Vorschlag von 23:40. Gelesen an #372 a59dc91b2f, nichts ausgeführt. Er gilt erst, wenn der Nutzer ihn angenommen hat. Die drei mit (*) markierten Sätze sind eure Lesart seiner Vorgabe, nicht seine Worte: Bitte legt sie ihm beim Annehmen einzeln vor, ein allgemeines Ja zum ADR verdeckt sie leicht.

## Nachtrag: Ein Weg für App und Server

29. Dezember 2026. Vorgabe des Nutzers: „Ich will hier keine 2 wege gehen, was die app kann kann der server“ und „wir haben app/server remote control parität vor dem merge“. Dieser Nachtrag ersetzt den Abschnitt „Zuerst der kurze Weg“ und dessen drei Grenzen.

**Entscheidung.**

- **Ein Weg.** App und Server nutzen denselben Code, dieselbe Adresse und dasselbe Zertifikat. Was ein Handy an der App darf, darf es am Server, mit denselben Rechten des Geräts. Eine eigene Erlaubnisliste des Servers gibt es nicht mehr.
- **Ein Gerätebestand.** (*) Ein in der App gekoppeltes Handy arbeitet am Server ohne neue Kopplung weiter, mit seinen Rechten, und umgekehrt. Ein Entzug gilt sofort überall, auch für offene Verbindungen. Geräte aus dem bisherigen Bestand des Servers werden neu gekoppelt.
- **Projekte wie in der App.** (*) Die Projekte beim Start sind die, die der Server öffnet, keine Grenze mehr. Ein gekoppeltes Handy sieht auch zuletzt geöffnete Projekte des Profils und kann sie öffnen, soweit die App das erlaubt.
- **Erlaubnisse wie in der App.** (*) „Alles erlauben“ verlangt beide Rechte des Geräts und fragt vorher nach. Es bleibt am Chat sichtbar und lässt sich zurücknehmen. Ein Auftrag vom Gerät läuft höchstens mit dem Profil, das am Rechner gewählt ist, oder mit einer so erteilten Erlaubnis. Das ersetzt den zweiten Teil von E329.
- **Einer je Profil.** Läuft die App oder der Server schon mit diesem Profil, beginnt der andere keine zweite Freigabe und sagt, warum.

**Bleibt.** Geräte koppeln und Rechte erteilen kann nur ein Mensch am Rechner, im Fenster oder am interaktiven Terminal. Kein Agent, Client-Token, Plugin, Skript und kein Handy kann das, auch nicht über eine Datei. Jeder Weg nennt das Recht, das er verlangt; ein Weg ohne Angabe ist gesperrt. Terminals, die ein Fenster brauchen, lehnt der Server mit einem Grund ab. Der Zugang bleibt auf das lokale Netz beschränkt (ADR 0053). Der normale Aufruf von `minimap serve` ändert sich nicht.

**Folgen.** Ein gekoppeltes Handy ist ein Zugang zum ganzen Profil, auch wenn am Rechner niemand sitzt. Mit „Alles erlauben“ arbeitet ein Agent dort ohne Rückfrage. Wer ein Handy verliert, entzieht ihm die Rechte am Rechner. Rechte je Projekt (86 bis 89) engen das später ein.

**Verworfen.** Ein eigener, engerer Weg für den Server: Er war als Übergang gedacht, verlangte ein zweites Koppeln und blieb bei jeder neuen Funktion zurück.

ENDE DES TEXTES

Dazu drei Hinweise:
1. „Auch nicht über eine Datei“ stimmt heute nicht (Lücke aus 366, dort ab Zeile 26). Mit einem gemeinsamen Bestand und „Alles erlauben“ gehört das Schließen in #372, als kritisches Kriterium in 369. Sonst sagt der ADR etwas Falsches.
2. Zum ersten Stern empfehle ich weiter eine einmalige Bestätigung am Terminal, zum zweiten die Projektauswahl als Grenze. Das ist mein Rat an den Nutzer, kein Einspruch: Entscheidet er für die volle Parität, gilt der Text so.
3. Plan: E329 (zweiter Teil), E87, E148 und E203 zieht die Leitung nach, sobald er angenommen hat. E87 und E203 gelten für `minimap serve` ohne Remote Control weiter.
