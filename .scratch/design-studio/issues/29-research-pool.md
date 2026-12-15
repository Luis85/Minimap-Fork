---
stage: build
---

# 29: Forschungsnotizen im lokalen Pool sammeln

**What to build:** Im Studio eine Interviewaussage oder Beobachtung ohne vorbereitete Persona erfassen und später im selben Ordner wiederfinden.

**Type:** task

**Status:** ready-for-agent

Plan: [Research im Studio](../specs/research-im-studio.md) · [Entscheidungen](../spec.md) A5, A6, A8 · R1, R2, R6 · [Klickweg](../prototype/produktstudio-gesamt/clickdummy.html#pool)

Für das Speichern den AppData-Port und den Fensterkontext nutzen. Vergleich für getrennte Umgebungen in `src/main/studio/assignments.ts`. Kein Vorgriff auf Clustering oder KI.

## Abnahmekriterien

- [ ] „Research“ ist über Studio erreichbar. Ein leerer Pool bietet direkt „Notiz anlegen“. Zurück lässt den aktiven Prototyp und dessen Feedbackentwurf unverändert.
- [ ] Art, Quelle oder Fallkürzel und Wortlaut lassen sich per Tastatur erfassen. Leere oder nur aus Leerzeichen bestehende Pflichtfelder verhindern das Speichern. Abbrechen erzeugt keinen Eintrag.
- [ ] Die gespeicherte Notiz öffnet sich mit derselben Kennung, Quelle, Art und ungekürztem Wortlaut nach dem Neustart. Zwei wortgleiche Eingaben erhalten unterschiedliche Kennungen.
- [ ] Die Liste lässt sich auf „Ohne Persona“ einschränken. Bis zur ersten Zuordnung gehören alle Notizen dazu.
- [ ] Ein zweiter Projektordner sieht keine Daten des ersten. Ein verspäteter Lesevorgang aus dem ersten Ordner ändert die zweite Ansicht nicht.
- [ ] Fehler beim Lesen oder Speichern werden als Wort angezeigt. Die Eingabe bleibt beim Schreibfehler erhalten. Beschädigte Daten werden nicht als leere Sammlung überschrieben.
- [ ] Ein Test mit einem eindeutigen Marker belegt die lokale Ablage und das Ausbleiben von Projektdateien und Modellaufrufen beim Anlegen und Öffnen.

## Comments

15.12.2026 · Übergabe an den Autopilot nach Prüfung von Umfang, Abhängigkeiten und Abnahmekriterien. Referenz für den Entwurf ist der Clickdummy bei `a092c22d9`.

15.12.2026 · Umsetzung im Branch von PR #71. Der Research-Pool liegt im lokalen App-Profil, getrennt nach geöffnetem Ordner. Der Hauptprozess prüft den Fensterkontext und vor dem Schreiben nochmals den gelesenen Stand. Keine Zuordnung zu Personas vor Ticket 31. Der separate Ideation-Entwurf gehört zur Discovery.

Gezielt 89 Tests bestanden, darunter IPC, Vertrag, Ablage und Rückkehr zur aktiven Version. Live-Prüfung mit eigenem Testordner bei 1030 und 1280 Pixeln, danach beendet. Fall 72 prüft Tastatur, Marker im Profil, unveränderte Projektdateien, Feedbackentwurf, Neustart und Filter. Im ersten Testaufbau fehlte nach dem Neustart die ID im Selektor, weil der Dialoghelfer keinen Rückgabewert weiterreicht. Nach Korrektur bestanden 71 und 72 zusammen und danach die gesamte Electron-Stufe mit Ersatzanbieter (232 bestanden, einer übersprungen). Die direkte Prüfung eines ausbleibenden Modellaufrufs erfolgt im Routentest.
