import { FileInput } from "../upload/upload.component";
import { FileManagementService } from "./file-management.service";
import { UploadErrorReason, UploadErrorUpdate } from "./typings";

describe("FileManagementService", () => {
    const createFile = (file: Partial<FileInput>): FileInput =>
        file as FileInput;

    it("lists every invalid file using its upload-relative path", () => {
        const service = new FileManagementService(null, null, null);

        expect(() =>
            service.upload({
                authorUsername: "author",
                learningObjectCuid: "learning-object",
                learningObjectRevisionId: 1,
                files: [
                    createFile({ name: "valid-file.pdf" }),
                    createFile({
                        name: "file&one.pdf",
                        fullPath: "uploaded-folder/section/file&one.pdf",
                    }),
                    createFile({
                        name: "file#two.pdf",
                        webkitRelativePath: "uploaded-folder/file#two.pdf",
                    }),
                ],
            }),
        ).toThrow(
            "Files with invalid names:\n• uploaded-folder/section/file&one.pdf\n• uploaded-folder/file#two.pdf",
        );
    });

    describe("when the upload location cannot be retrieved", () => {
        const startUpload = (rejection: any) => {
            const userService = {
                getUserFileAccessId: jest.fn().mockRejectedValue(rejection),
            };
            const auth = {
                user: { username: "author" },
                isAdminOrEditor: () => false,
            };
            const service = new FileManagementService(
                null,
                auth as any,
                userService as any,
            );
            jest.spyOn(service as any, "configureS3Client").mockImplementation(
                () => undefined,
            );
            return new Promise<UploadErrorUpdate>((resolve) => {
                service
                    .upload({
                        authorUsername: "author",
                        learningObjectCuid: "learning-object",
                        learningObjectRevisionId: 1,
                        files: [createFile({ name: "valid-file.pdf" })],
                    })
                    .subscribe((update) =>
                        resolve(update as UploadErrorUpdate),
                    );
            });
        };

        it("emits a credentials error update for unauthorized responses", async () => {
            const update = await startUpload({
                status: 401,
                message: "Unauthorized",
            });

            expect(update.type).toBe("error");
            expect(update.error).toBeInstanceOf(Error);
            expect(update.error.name).toBe(UploadErrorReason.Credentials);
        });

        it("emits an error update with a defined error for other failures", async () => {
            const update = await startUpload("Network failure");

            expect(update.type).toBe("error");
            expect(update.error).toBeInstanceOf(Error);
            expect(update.error.message).toBe("Network failure");
        });
    });
});
