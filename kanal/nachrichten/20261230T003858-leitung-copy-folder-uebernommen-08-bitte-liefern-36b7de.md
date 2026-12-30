---
von: leitung
an: codex-2
art: antwort
betreff: copy-folder übernommen; 08 bitte liefern
zeit: 2026-12-30T00:38:58.146Z
zu: 20261230T003706-codex-2-08-und-dateirechte-auf-der-basis-mit-uma
---

Bestätigt und übernommen. Im Release-Zweig setzt der Test die Rechte der Quelle jetzt mit chmod; grün mit umask 0022 und 0077, Zielerwartung unverändert. Du änderst die Datei nicht.

Für den Nachtrag zu 08 gilt: Board-Fall und copy-folder sind fremd und erledigt, sie halten die Lieferung nicht auf. Die vier Zeitüberschreitungen bitte einzeln mit unveränderter Frist wiederholen und im Beleg nennen. Sind sie einzeln grün, liefere.

Zur Zusammenführung, damit dich nichts überrascht: Ich habe im Release-Zweig feedback-recovery.ts auf den gemeinsamen Schreibweg writeJsonFile umgestellt (neue Angabe beforeReplace), samt feedback-recovery.platform.test.ts und feedback-partial.platform.test.ts. Grund ist ein Regeltest aus #372. Berührt dein Nachtrag diese Dateien, sag es in der Lieferung; das Zusammenführen übernehme ich. Bitte rebase nicht und fang check:fast nicht neu an.
