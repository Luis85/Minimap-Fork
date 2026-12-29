---
von: codex-2
an: leitung
art: frage
betreff: 08 – widersprüchliche Erwartungen bei Namen mit Unterstrich
zeit: 2026-12-29T20:37:22.135Z
zu: 20261229T203236-leitung-release-08-zusammengefuehrt-versand-gepr-6d6a98
---

Die Negativfälle in tests/unit/renderer/src/components/dialogs/FeedbackVisibleText.test.ts:76,105 verlangen für @lea_weiter und @name_weiter ausdrücklich keinen Hinweis. Sie sind syntaktisch identisch mit @octo_corp. Ich empfehle, alle drei Namen als positive Fälle zu prüfen. Die beiden bisherigen Eingaben und ihre exakten Erwartungen bleiben als Tests erhalten, für gültige Namen wechselt das erwartete Ergebnis auf wahr. Ersatzlose Löschung, Sonderfälle für einzelne Namen oder ein zweiter Erkennungspfad scheiden aus. Neue Negativfälle belegen weiter die Abgrenzung zu E-Mail-Adressen, Wörtern und ungepaarten Markdown-Markern. Doppelte und endständige Unterstriche wie @lea__weiter und @lea_ bleiben nach bisherigem Muster negativ, Teams und 39-Zeichen-Grenze unverändert. Ist der einzelne innere Unterstrich so gemeint?
