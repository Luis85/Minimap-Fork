# Clickdummy: Composer und Verlauf auf der Handyseite (composer/05)

Bauen: `node .scratch/composer/prototype/handy/build.mjs`, Ergebnis `dist/clickdummy.html`. Nicht mit `npm run clickdummy`: Die Werkbank kennt Nuxt UI nicht, das die Handyseite braucht.

Composer, Kontextmenü und Verlauf sind dieselben Dateien wie am Rechner, siehe [neuer-chat](../../../sessions/prototype/neuer-chat/README.md). Hier stehen sie in der echten Handyseite von Remote Control.

## Durchklicken

- `#liste`, `#neu`: Unter der Liste beginnt ein neuer Chat. Vorschläge erscheinen erst beim Schreiben.
- `#chat`: der Composer in Ruhe, darüber Zähler. `#schreiben`: derselbe geöffnet.
- `#menue`, `#suche`: Kontextmenü und Projektsuche.
- `#auftrag`: „Fehler beheben“ mit zwei Angaben.
- `#pull`: derselbe Composer an einem Pull Request, mit anderen Vorschlägen.
- Der Kreis oben rechts öffnet „Im Chat“.

## Echt und erfunden

Echt sind Rahmen, Kopf, Listenzeilen und Reiter der Handyseite. Neu sind Composer, Menü und Verlauf. Erfunden sind Chats, Antworten und der Pull Request. Start, Inbox und Einstellungen sind hier leer: Ihre Reiter tun nichts.

## Was sich gegenüber heute ändert

- **Plus:** statt vier Einträgen das ganze Kontextmenü. `AttachMenu.vue` und `MentionSheet.vue` entfallen.
- **Kreis im Kopf:** öffnet „Im Chat“ am Composer statt „Mehr zum Chat“. Ob dessen übrige Angaben ins Menü „⋯“ ziehen, ist offen.
- **Zähler:** neu über dem Feld.
- **Verlauf:** Arbeit steht in einer Zeile zum Aufklappen.

## Nicht gezeigt

Freigaben, Rückfragen, Zweige, Mindmap, Terminal und Anhängen von Bildern. Die Statuswörter sind die heutigen der Handyseite („frei“); „bereit“ und „wartet“ kommen mit sessions/130. Die Bildschirmtastatur ist im Entwurf nicht nachgebildet.
