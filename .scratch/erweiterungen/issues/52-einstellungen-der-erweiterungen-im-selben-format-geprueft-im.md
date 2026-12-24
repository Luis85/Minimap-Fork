# 52: Einstellungen der Erweiterungen im selben Format, geprüft im Kern

**What to build:** Das Manifest einer Erweiterung nennt seine Einstellungen im Format der Schicht, und der Kern prüft jeden Wert gegen das Manifest.

**Type:** task

**Blocked by:** app-rahmen/117, app-rahmen/118

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 101

**Anforderungen:** A15

## Abnahmekriterien

- [ ] `extension.json` nimmt die Definition der Schicht an; die vier bestehenden Arten (`boolean`, `number`, `string`, `choice`) bleiben gültig.
  - Prüfung: standard · Test mit einem alten und einem neuen Manifest · manual
- [ ] Der Hauptprozess weist einen Wert ab, der nicht zur Definition passt (`invalid`); heute prüft nur der Client.
  - Prüfung: critical · Test der Route mit einem ungültigen Wert · manual
- [ ] Eine Erweiterung liest und schreibt nur die Schlüssel ihres Namensraums `<plugin>.<schlüssel>`.
  - Prüfung: critical · Test: Zugriff auf einen fremden Schlüssel antwortet `not-allowed` · manual
- [ ] Die Ablagen bleiben, wo sie sind: `extension-data/<id>/settings.json` im Profil und `.minimap/extension-settings/<id>.json` im Projekt; die generierten Typen von `packages/extension-api` sind nachgezogen.
  - Prüfung: standard · Regeltest der generierten Typen; `docs/erweiterungs-api.md` nachgezogen · manual

## Comments
