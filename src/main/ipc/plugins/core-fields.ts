// Die Auswahl gilt nur für vertrauenswürdige Kernteile. Ein Blatt ist ein
// fachlicher Dienst, keine Kopie. Die Bündel darüber werden neu aufgebaut.
type Selection = { readonly [name: string]: true | Selection }
export type CoreFields<T> = { readonly [K in keyof T]-?: true | CoreFields<NonNullable<T[K]>> }

function select(source: unknown, fields: Selection): unknown {
  if (!source || typeof source !== 'object') return source
  const entries = []
  for (const [name, selection] of Object.entries(fields)) {
    if (!Object.hasOwn(source, name)) continue
    const value: unknown = Reflect.get(source, name)
    entries.push([name, selection === true ? value : select(value, selection)])
  }
  return Object.freeze(Object.fromEntries(entries))
}

// Die Typgrenze der internen Verdrahtung. Die generische öffentliche Plugin-API
// bekommt weder den Zusammenbau noch Zugriff auf die Auswahl.
export function coreFields<T>(parts: T, fields: Selection = {}): T {
  return select(parts, fields) as T
}
