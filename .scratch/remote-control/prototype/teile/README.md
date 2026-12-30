# Gemeinsame Teile der Clickdummys

Momentaufnahmen der Handyseite für [Gedankenbaum](../pr-stack/README.md), [User Feedback](../user-feedback/README.md) und [Zielbild](../zielbild/README.md). Die Entwürfe hängen damit nicht am Stand der App und lassen sich auch dann öffnen, wenn sich die Handyseite ändert.

| Datei | Herkunft |
| --- | --- |
| `ScreenHeader.vue` | früherer Kopf der Handyseite, ohne die Zurück-Geste der App |
| `ScreenNotice.vue`, `ScreenDock.vue`, `phone.css` | unverändert aus der Handyseite von #372 |
| `MessageField.vue` | eigene, vereinfachte Fassung des Eingabefelds (`PhoneComposer.vue` in #372): Text, Senden, Unterbrechen und Namen von Anhängen |

Es sind Entwürfe, keine Vorlage für die App. Maßgeblich ist der Code unter `src/renderer/src/phone/`.
