export function readableBundle(input: string, about: string): Promise<{ content: string; modules: string[] }>
export function outdated(file: string, code: string, command: string): Promise<string | undefined>
export function writeOrCheck(file: string, code: string, command: string): Promise<void>
