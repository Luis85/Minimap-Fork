# 45: Veröffentlichung und Vertrauen für den Marktplatz klären

**What to build:** Die verantwortliche Person entscheidet Herausgeberprüfung, zulässige Paketarten, Lizenzen, Moderation, Widerruf und Aufbewahrung vor einer öffentlichen Veröffentlichung.

**Type:** grilling

**Plan:** [Entscheidungen D6, D15](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md) · [App, Kern und Plugins](../../architecture/specs/plugin-app-core.md)

**Blocked by:** 43, erweiterungen/50

**Status:** ready-for-human

## Umsetzungsschnitt

Herausgeber, Rechte, Moderation, Widerruf, Aufbewahrung und Betrieb anhand eines Missbrauchsfalls abstimmen. Freigabe durch die verantwortliche Person dokumentieren. Keine Veröffentlichung und kein Nutzerkonto anlegen.

Die Entscheidung aus erweiterungen/50 zur Trennung von Lese- und Eingriffsrechten als Grundlage verwenden. Sie ersetzt nicht die Marktplatzentscheidung über Herausgeber und Rückruf.

## Abnahmekriterien

- [ ] Eine Entscheidungsmatrix trennt deklarative Pakete von ausführbarem Fremdcode und benennt Schutz, Verantwortung und verbleibende Risiken.
  - Prüfung: critical · Das Protokoll benennt einen Verantwortlichen pro Risiko · manual
- [ ] Fragen zu Hosting, Identitätsnachweis und Sperrung haben dokumentierte Verantwortliche. Bis zur Entscheidung gibt es keine öffentliche Übertragung.
  - Prüfung: critical · Es wird kein Paket übertragen · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Freigabeprotokoll mit Missbrauchsfall, Beschwerde und zurückgezogener Version · manual

## Comments

21.12.2026 · Übergabe an eine Person. Verantwortliche entscheiden über Herausgeber, Moderation und Widerruf.
