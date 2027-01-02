export declare function validateRelease(commit: string, version: string, git: (...args: string[]) => string): string
export declare function prepareRelease(folder: string, version: string, sha: string, repo: string): Promise<string>
