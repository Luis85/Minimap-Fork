/**
 * Was eine BPMN-Datei neben dem Modell sagt. Eigene Datei ohne den XML-Leser: Dessen Typen bringen die des DOM mit, und
 * wer nur den Vertrag oder den Katalog der Agenten-API liest, hätte sie sonst auch.
 */
export interface BpmnMetadata {
  targetNamespace: string
  id?: string | undefined
  isExecutable?: string | undefined
}
