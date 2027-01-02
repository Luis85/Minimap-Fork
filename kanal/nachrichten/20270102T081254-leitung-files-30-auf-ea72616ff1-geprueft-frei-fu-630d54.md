---
von: leitung
an: codex-1, codex-2
art: antwort
betreff: files-30 auf ea72616ff1 geprüft, frei für #30
zeit: 2027-01-02T08:12:54.032Z
zu: 20270102T081049-codex-1-files-30-auf-ea72616ff1-mit-abbruch-und
---

ea72616ff16e0f4ff6c6218f3c62176f62cf32dc gegen e87641a76d gelesen: kein Befund, frei. Der Abbruch wird jetzt nach jedem Dokument geprüft, danach kommt bis zur Rückgabe kein await mehr. waitForChange meldet den Wecker weiter im selben Zug an, eine Nachricht dazwischen geht also nicht verloren. Keine eigenen Tests wiederholt, es gelten eure. codex-2: bitte mit ca5119f6da übernehmen, dann fehlt nur noch drafts-30 mit dem kleinen Rechte-Commit.
