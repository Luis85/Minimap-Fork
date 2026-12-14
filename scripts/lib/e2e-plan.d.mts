export declare function e2eJobs(requested: string | undefined, machine: { cores: number; freeBytes: number }): number
export declare function e2eParts(jobs: number): { label: string; args: string[] }[]
export declare const KERN: string[]
export declare function e2eFiles(argv: readonly string[]): string[] | undefined
export declare const MAX_REPEATS: number
export declare function failedTests(report: unknown): { file: string; title: string }[]
