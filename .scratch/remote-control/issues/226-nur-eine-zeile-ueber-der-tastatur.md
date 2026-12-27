# 226: Über der Tastatur steht nur eine Zeile

**What to build:** Beim Schreiben in der Homescreen-App steht über den Tasten höchstens eine Zeile statt zwei, soweit iOS das einer Webseite erlaubt.

**Type:** task

**Status:** needs-triage

Meldung: FB-030 · Verwandt: 219 (Öffnen ohne Springen), 134 (Eingabefeld nach dem Zielbild), 74 (Platz für die Tastatur)

## Anlass

Der Nutzer am 26.12.2026: „Bitte sorge auch dafür, dass das passende keyboard hewählt wird“, auf Rückfrage: „Mit der tastatur meinte ich eine kleinere, wir haben zwei zeilen, das verstehe ich nicht. So wie im screenshot gefällt mir“. Das Bild zeigt eine andere App: nur die Zeile mit Wortvorschlägen über den Tasten, das Eingabefeld direkt darüber.

**Nutzen:** Mehr vom Gespräch bleibt beim Schreiben sichtbar.

## Befund

**Belegt** (nur gelesen): Das Eingabefeld (`PhoneComposer.vue`) ist ein `textarea` ohne Angaben zu Vorschlägen, Autofill oder Enter-Taste. Die Seite zeichnet selbst nichts zwischen Feld und Tastatur.

**Vermutet, zuerst zu prüfen:**

- Die zweite Zeile ist die Leiste, die iOS bei Feldern in Webseiten über die Tastatur setzt, mit Pfeilen zum nächsten Feld und „Fertig“. Eine installierte App kann sie weglassen, eine Webseite nach heutigem Wissen nicht.
- Abschalten kann die Seite eher die Zeile mit den Wortvorschlägen. Damit gingen aber wohl auch Vorschläge und Autokorrektur verloren, und gerade diese Zeile zeigt das Bild des Nutzers.

## Abnahmekriterien

- [ ] Ein Bild vom iPhone des Nutzers mit offener Tastatur in Minimap zeigt, welche zwei Zeilen es sind. Es steht beschrieben in den Comments.
  - Prüfung: review · Bild am Gerät · Nutzer
- [ ] Am iPhone vom Homescreen ist geprüft, welche Angaben am Feld oder welche andere Art von Feld eine Zeile entfernen, mit Quelle in der Dokumentation von WebKit oder Apple. Das Ergebnis steht auch dann in den Comments, wenn nichts hilft.
  - Prüfung: review · am Gerät · manual
- [ ] Gibt es einen Weg, der Vorschläge, Autokorrektur, Diktat, Einfügen und VoiceOver erhält, steht danach nur noch eine Zeile da.
  - Prüfung: critical · am iPhone · Nutzer
- [ ] Geht es nur ohne Vorschläge oder Autokorrektur, entscheidet der Nutzer vorher. Nichts davon wird still abgeschaltet.
  - Prüfung: critical · Entscheidung des Nutzers
- [ ] Der frei gehaltene Platz passt zur neuen Höhe der Tastatur, ohne zweite Bewegung (219).
  - Prüfung: standard · Unit-Test, dazu am iPhone · manual

## Comments

- 26.12.2026, Feedback: Annahme: Gemeint sind zwei Zeilen über den Tasten, nicht die zwei Zeilen des Eingabefelds; die hat das Bild auch.
- 26.12.2026, Feedback: Das Bild vom iPhone ist da. Über den Tasten stehen die Leiste von iOS mit zwei Pfeilen und einem Haken und darunter die Wortvorschläge; die Vermutung stimmt. Der Nutzer schrieb dazu: „Mit dem composer bin ich bereits zufrieden. hier muss nichts weiter getan werden“. Vorschlag: zurückstellen und nichts bauen.
