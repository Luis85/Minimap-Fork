# 06: Projekt-Skill anlegen und bearbeiten

**What to build:** Eine eigene Ansicht legt Projekt-Skills an und bearbeitet Beschreibung, Anleitung und Begleitdateien, geschützt vor Änderungen von außen.

**Type:** task

**Blocked by:** 05

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D2, D5, D9, D10, D11 · [ADR 0056](../../../docs/adr/0056-projekt-skills-bearbeiten.md)

## Abnahmekriterien

- [ ] „Neuer Skill“ verlangt einen gültigen, freien Namen, eine Beschreibung und mindestens einen Agenten und öffnet danach den Editor.
  - Prüfung: standard · ungültiger, vergebener und gültiger Name · studio
- [ ] Speichern schreibt nur auf Klick oder Tastenkürzel, nur im Projekt, und nennt die geschriebenen Dateien.
  - Prüfung: critical · persönlicher Skill und Pfad außerhalb werden abgelehnt · manual
- [ ] Angaben im Kopf der `SKILL.md`, die Minimap nicht kennt, bleiben beim Speichern unverändert.
  - Prüfung: critical · Vergleich Byte für Byte außerhalb der geänderten Felder · manual
- [ ] Hat sich die Datei seit dem Lesen geändert, überschreibt Minimap sie nicht und bietet das vorhandene Zusammenführen an.
  - Prüfung: critical · Änderung von außen vor dem Speichern · manual
- [ ] Ungespeicherter Text bleibt als Entwurf erhalten; Verlassen fragt nach Speichern, Verwerfen oder Abbrechen.
  - Prüfung: standard · Tab wechseln, schließen, Neustart · studio
- [ ] Persönliche Skills und Skills aus einem Workflow sind nur lesbar.
  - Prüfung: standard · beide Arten öffnen · studio
- [ ] Begleitdateien sind aufgelistet und lassen sich öffnen; der Explorer bietet bei einer `SKILL.md` „Als Skill bearbeiten“.
  - Prüfung: standard · beide Wege · studio
- [ ] ADR 0028 und ADR 0035 haben einen Nachtrag, `PRODUCT.md` nennt die Ausnahme, `GLOSSARY.md` die neuen Begriffe.
  - Prüfung: review · Texte stimmen mit ADR 0056 überein · manual

## Comments

25.12.2026 · Schreibt zunächst nur Skills, die in einem Ordner liegen oder in beiden gleich sind; „abweichend“ löst 09 auf.
