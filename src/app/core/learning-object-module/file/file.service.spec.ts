import { HttpClient } from "@angular/common/http";
import { FileService } from "./file.service";
import { LearningObject } from "@entity";
import { of, Subscription, throwError } from "rxjs";
import type {
    DocumentParserStatus,
    FileContentProcessingStatus,
    FileProcessingStatusResponse,
} from "./file-processing-status.types";
import { FILE_METADATA_ROUTES } from "./file.routes";

describe("FileService previews", () => {
    let service: FileService;
    let openSpy: jest.SpyInstance;

    beforeEach(() => {
        service = new FileService({} as HttpClient);
        openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
    });

    afterEach(() => {
        openSpy.mockRestore();
    });

    it.each(["lesson.ipynb", "LESSON.IPYNB"])(
        "allows %s to be previewed",
        (fileName) => {
            expect(FileService.canPreview(fileName)).toBe(true);
        },
    );

    it("opens notebooks in notebook mode in the shared preview route", async () => {
        const url = "https://files.example.com/lesson.ipynb?token=signed-value";

        await service.previewLearningObjectFile(url, "lesson.ipynb");

        expect(openSpy).toHaveBeenCalledWith(
            `/preview/code?url=${encodeURIComponent(url)}&type=notebook&filename=lesson.ipynb`,
            "_blank",
            "noopener,noreferrer",
        );
    });
});

describe("FileService document parsing", () => {
    const EXPECTED_STATUS_POLL_INTERVAL_MS = 5_000;
    const learningObjectId = "507f1f77bcf86cd799439012";
    const file: LearningObject.Material.File = {
        _id: "507f1f77bcf86cd799439011",
        storageRevision: 1,
        name: "lesson.pdf",
        extension: "pdf",
        fileType: "application/pdf",
        date: "2026-10-27",
    };
    const response = (
        processingStatus: FileContentProcessingStatus,
        storageRevision = 1,
    ): FileProcessingStatusResponse => ({
        fileId: file._id,
        storageRevision,
        processingStatus,
    });

    let service: FileService;
    let get: jest.Mock;
    let post: jest.Mock;
    let subscription: Subscription;
    let statuses: DocumentParserStatus[];

    const watch = (material = file) => {
        subscription = service
            .watchDocumentParsing(learningObjectId, material)
            .subscribe((status) => statuses.push(status));
    };

    beforeEach(() => {
        jest.useFakeTimers();
        post = jest.fn(() => of(response("queued")));
        get = jest.fn(() => of(response("processing")));
        service = new FileService({ post, get } as unknown as HttpClient);
        statuses = [];
    });

    afterEach(() => {
        subscription?.unsubscribe();
        jest.useRealTimers();
    });

    it("starts once and checks status until the file settles", () => {
        get.mockReturnValueOnce(of(response("processing"))).mockReturnValueOnce(
            of(response("partial_success")),
        );
        expect(post).not.toHaveBeenCalled();
        watch();
        expect(post).toHaveBeenCalledWith(
            FILE_METADATA_ROUTES.START_FILE_PROCESSING(
                learningObjectId,
                file._id,
            ),
            {},
            expect.objectContaining({ withCredentials: true }),
        );
        expect(get).not.toHaveBeenCalled();
        jest.advanceTimersByTime(EXPECTED_STATUS_POLL_INTERVAL_MS);
        expect(statuses).toEqual(["queued", "processing"]);
        jest.advanceTimersByTime(EXPECTED_STATUS_POLL_INTERVAL_MS);

        expect(statuses).toEqual(["queued", "processing", "partial_success"]);
        expect(post).toHaveBeenCalledTimes(1);
        expect(get).toHaveBeenCalledTimes(2);
    });

    it.each(["success", "partial_success", "failure", "cancelled"] as const)(
        "does not poll when the start returns %s",
        (status) => {
            post.mockReturnValue(of(response(status)));
            watch();
            jest.advanceTimersByTime(EXPECTED_STATUS_POLL_INTERVAL_MS);

            expect(statuses).toEqual([status]);
            expect(get).not.toHaveBeenCalled();
        },
    );

    it.each(["success", "partial_success", "failure", "cancelled"] as const)(
        "stops polling after processing reaches %s",
        (status) => {
            get.mockReturnValueOnce(
                of(response("processing")),
            ).mockReturnValueOnce(of(response(status)));
            watch();
            jest.advanceTimersByTime(5 * EXPECTED_STATUS_POLL_INTERVAL_MS);

            expect(statuses).toEqual(["queued", "processing", status]);
            expect(subscription.closed).toBe(true);
            expect(get).toHaveBeenCalledTimes(2);
        },
    );

    it("reports a changed file revision even when local metadata has no revision", () => {
        get.mockReturnValue(of(response("success", 2)));
        watch({ ...file, storageRevision: undefined });
        jest.advanceTimersByTime(EXPECTED_STATUS_POLL_INTERVAL_MS);

        expect(statuses).toEqual(["queued", "unavailable"]);
    });

    it("reports request errors as unavailable", () => {
        get.mockReturnValue(throwError(() => new Error("Network error")));
        watch();
        jest.advanceTimersByTime(2 * EXPECTED_STATUS_POLL_INTERVAL_MS);

        expect(statuses).toEqual(["queued", "unavailable"]);
        expect(get).toHaveBeenCalledTimes(1);
    });

    it("stops checks when the watcher unsubscribes", () => {
        watch();
        subscription.unsubscribe();
        jest.advanceTimersByTime(EXPECTED_STATUS_POLL_INTERVAL_MS);

        expect(statuses).toEqual(["queued"]);
        expect(get).not.toHaveBeenCalled();
    });
});
