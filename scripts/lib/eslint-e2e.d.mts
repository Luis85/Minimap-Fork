/** Das erste Argument eines Aufrufs von `find` oder `findAll`, sonst `undefined`. */
export function selectorArgument(node: {
  callee: { type: string; name?: string }
  arguments: { type: string }[]
}): { type: string } | undefined
