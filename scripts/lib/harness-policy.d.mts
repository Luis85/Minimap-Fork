export const portFiles: ReadonlyMap<string, readonly string[]>
export const cliMethods: ReadonlySet<string>
export function modelRoute(path: string | undefined): boolean
export function cliAllowed(file: string, method: string, path: string | undefined): boolean
export function printCall(file: string, args: string | undefined): boolean
