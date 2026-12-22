/** Serialized processing states returned by the file metadata status endpoint. */
export type FileContentProcessingStatus =
    | "not_started"
    | "queued"
    | "processing"
    | "success"
    | "partial_success"
    | "failure"
    | "cancelled";

export type DocumentParserStatus =
    | FileContentProcessingStatus
    | "checking"
    | "unavailable";

export function isUsableProcessingStatus(
    status: DocumentParserStatus,
): boolean {
    return status === "success" || status === "partial_success";
}

export function isSettledProcessingStatus(
    status: DocumentParserStatus,
): boolean {
    return (
        isUsableProcessingStatus(status) ||
        status === "failure" ||
        status === "cancelled"
    );
}

export interface FileProcessingStatusResponse {
    fileId: string;
    storageRevision: number;
    processingStatus: FileContentProcessingStatus;
    lastUpdatedDate?: string;
}
