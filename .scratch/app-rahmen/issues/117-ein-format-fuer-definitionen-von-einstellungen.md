# 117: Ein Format für Definitionen von Einstellungen

**What to build:** Eine Definition einer Einstellung als reine Daten in `src/shared`: Schlüssel, Art, Vorgabe, Grenzen, Geltung, Merkmal „trägt Rechte“, Titel und Suchwörter aus dem Textkatalog; Typ und Schema des Werts leiten sich daraus ab.

**Type:** task

**Blocked by:** workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 88, 97, 101

**Anforderungen:** A14, A15

Hängt an workflow-board/68, weil die Schritte 5 bis 11 nach der Stopp-Regel erst nach dem Test der Hypothese beginnen (E97). app-rahmen/50 (ein Schema für Einstellungen) ist gebaut (Stufe `verify`); die Definition löst dessen Valibot-Schema als Quelle ab.

## Abnahmekriterien

- [ ] Die Arten sind Schalter, Text, mehrzeiliger Text, Zahl, Regler, Auswahl, Datei, Ordner, Farbe und `secret`, dazu Gruppen, Listen und Unterseiten.
  - Prüfung: standard · Unit-Test je Art: Schema aus Definition, gültiger und ungültiger Wert · manual
- [ ] Eine Definition enthält keine Funktion; Sichtbarkeit und Sperre stehen als `when: { key, equals }`.
  - Prüfung: standard · Typtest: eine Funktion im Feld lässt der Typ nicht zu · manual
- [ ] Jede Definition nennt genau eine Geltung, `app` oder `folder`; mit dem Merkmal „trägt Rechte“ lässt der Typ `folder` nicht zu.
  - Prüfung: critical · Typtest und Unit-Test · manual
- [ ] Titel und Suchwörter sind Schlüssel des Katalogs `src/shared/i18n/`; eine Beschreibung dient nur `settings.describe` und der Suche.
  - Prüfung: review · Test: jeder Titel einer Definition hat einen Eintrag in beiden Sprachen · manual

## Comments
