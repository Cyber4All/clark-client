const IGNORED_SYSTEM_FILES = new Set([".DS_Store"]);

export function filterUploadFiles<T extends { name: string }>(files: T[]): T[] {
    return files.filter((file) => !IGNORED_SYSTEM_FILES.has(file.name));
}
