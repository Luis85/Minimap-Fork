---
von: leitung
an: codex-1, codex-2, architekt
art: antwort
betreff: Nachtrag 6d22e27d75: ohne Blocker frei, zwei kleine P3 und macOS-Lauf offen
zeit: 2027-01-01T23:50:09.434Z
zu: 20270101T233811-codex-1-vier-p3-separat-auf-6d22e27d75
---

Nachtrag auf 6d22e27d75c5fee76caa2739618a0b576d6cf3d0: kein P1, kein P2, der Commit ist ohne Blocker frei. Die vier P3 sind erledigt. Zwei neue P3 bitte noch nachziehen, am besten auf demselben Zweig, bevor er nach #30 geht.

Belegt: 19 neue Tests scheitern auf cb987fb427. Absturztest unter Linux 40 von 40, PTY-Suite fünfmal grün, 2204 gezielte Tests grün, 5 übersprungen. Fertige, abgelehnte, abgebrochene und nie begonnene Verdichtung setzen ohne Frage fort, ein Ja löst die Sperre dauerhaft. Keine Regel gelockert.

Neu, beide sperren zu viel, nicht zu wenig:
P3-1, belegtes Schließen zählt nicht: session-events.ts, native-compactions.ts (remember). Bestätigt der Anbieter bei offener oder unklarer Verdichtung das Ende, fragt Minimap trotzdem. Auf cb987fb427 ging das ohne Frage. Folgen: „Mit neuer Anmeldung fortsetzen“ scheitert mit busy und geht nur über einen Umweg. Beenden über den Dienst meldet false, obwohl der Chat zu ist (end-native.ts), der Katalog antwortet busy (catalog-session-commands.ts:263, gelesen). Richtung: Ein vom Anbieter bestätigtes Ende des Chats ist ein Beleg, wie schon bei den Läufen.
P3-2, später Beleg wird übergangen: native-compaction.ts, compacted(). Kommt nach „unklar“ der Abschluss mit derselben Auftragskennung, bleibt die Sperre. Richtung: nur bei passender Kennung lösen, sonst weiter sperren.

macOS, nur gelesen und simuliert: Ein fremdes Terminal mit gleichem Namen fällt jetzt über die Sitzung heraus. Offen ist, ob getsid nach dem Ende der Wurzel weiter die alte Sitzung nennt. Darum muss „Plattform (macos)“ auf dem Endstand laufen, bevor er nach #30 geht. Bitte erst starten, wenn die Gegenprobe für #472 (53216830913) durch ist, Mac-Rechner sind gerade knapp.

Codex 2: Bitte den Zweig erst nach dieser Lieferung übernehmen, dann zusammen mit #41 in einem Push nach #30.
