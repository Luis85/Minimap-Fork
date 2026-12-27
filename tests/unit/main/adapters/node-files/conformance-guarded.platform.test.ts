/**
 * Dieselbe Konformitätssuite für die Türen eines Agenten (agenten-zugriff/65, M2-68): Wo nichts gesperrt ist, antwortet
 * der Port durch sie genau wie für den Besitzer.
 */
import { heldDoor, watchedDoor } from '@src/main/adapters/node-files/door'
import { filesThrough } from '@src/main/adapters/node-files/text-files'
import { environmentFilesConformance } from '@tests/files/conformance'

const nothing = async () => false
if (process.platform === 'linux') environmentFilesConformance('festgehalten', () => filesThrough(heldDoor(nothing)))
environmentFilesConformance('verglichen', () => filesThrough(watchedDoor(nothing)))
