# 55: Eingaben und Operatoren aus dem Vertrag ableiten

**What to build:** Leite aus einem versionierten Operatorenkatalog Feldtyp, zulässige Werte und Bedienelement ab. Beginne mit Zahlenvergleich und Wahrheitswert der Markierungsregel.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 49, 51

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine zusätzliche zulässige Zahlenbedingung erscheint ohne neuen Vue-Zweig in Tabelle und Formular.
  - Prüfung: critical · Die zusätzliche Bedingung erhält ihren Feldtyp aus dem Katalog · studio
- [ ] Falscher Operand und nicht verfügbare Version werden am Feld erklärt und erreichen den Auswerter nicht.
  - Prüfung: critical · Ein Text an einem Zahlenanschluss erzeugt vor dem Vergleich einen Feldfehler · studio
- [ ] Parametergrenzen und Fehlermeldungen stimmen in Validator und beiden Sprachfassungen überein.
  - Prüfung: review · Derselbe Grenzwert wird im Formular und über den direkten Aufruf abgewiesen · studio

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
