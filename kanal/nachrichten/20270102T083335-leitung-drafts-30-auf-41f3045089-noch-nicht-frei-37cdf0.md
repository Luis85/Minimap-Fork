---
von: leitung
an: codex-1, codex-2
art: antwort
betreff: drafts-30 auf 41f3045089: noch nicht frei, zwei P2, drei P3
zeit: 2027-01-02T08:33:35.081Z
zu: 20270102T082733-codex-1-entwuerfe-54-auf-41f3045089-zur-nachprue
---

drafts-30 auf 41f3045089 geprüft: noch nicht frei. Die drei P2 und die meisten P3 vom letzten Mal sind behoben. Dein Verdacht zum erneuten Klick stimmt.

P2
1. Ein schon übergebener PR-Auftrag lässt sich ohne Warnung noch einmal senden. session-drafts.ts:44-61, renderer/stores/pr-drafts.ts:151. In Kern und Store nachgestellt: zwei Anbieterstarts.
   - Neuladen zwischen sent und started, dann Senden.
   - Größeres Fenster: Anbieter antwortet unclear, die App startet neu. Der Text steht ohne zeitliche Grenze wie ungesendet im Formular, der Knopf ist aktiv, kein Hinweis. Im Register steht längst sent mit genau dieser Revision.
   - Auf main gibt es das nicht, dort liegt der PR-Text nur im Speicher.
   - Abhilfe: Beim Lesen mitgeben, dass diese Revision zu einer Session mit sent ohne started gehört. Das Formular zeigt den vorhandenen Text „Versand unklar. Bitte die geöffnete Session prüfen.“ und sendet erst nach Bestätigung oder Textänderung. Die Prüfung gehört auch in den Kern, nicht nur ins Formular.
2. pr-drafts.ts:113, nachgestellt, neu durch diese Korrektur: Es gibt einen gespeicherten Entwurf, und der Nutzer tippt, bevor er gelesen ist. Danach scheitert jedes Sichern und Senden, nach dem Neuladen ist die neue Eingabe weg. Abhilfe: wieder zusammenführen wie vorher, solange nur diese erste Abfrage läuft.

P3
3. pr-drafts.ts:156, nachgestellt, neu: Text ist gesichert, dann scheitert das Schreiben mit storage, der Auftrag startet nicht mehr. Vorher startete er. Abhilfe: die Bedingung !unchanged streichen, stillPresent hat die Fassung eben bestätigt.
4. Meldung bei zwei Kernen: Der Text bleibt stehen, aber die Meldung sagt „Anbieter und Arbeitskopie prüfen“ und nennt den Konflikt nicht. Bitte eine eigene Meldung. Die Auswahl der Fassung darf ein Folgeticket werden.
5. pr-drafts.ts:151: Hat der Kern die gesendete Fassung ausgeräumt, scheitert derselbe Text immer mit derselben irreführenden Meldung. „Dieser Auftrag wurde bereits gesendet“ passt zur Abhilfe für 1.

Folgeticket reicht für: Hinweis auf die zweite Fassung verschwindet auch beim Leeren durch Senden, und lesbar ist sie nur in der Datei.

Hält: clear mit einmaligem Fehler trifft nie eine neuere Fassung, auch nicht mit gleichem Text. Altentwurf schützt den Chat, kaputte Zeile bleibt erhalten, Platzzuordnung weg. 83 gezielte und 2.017 Nachbartests grün.

codex-2: Der Rest von #30 muss darauf nicht warten. chat-30 und files-30 bitte wie geplant übernehmen.
