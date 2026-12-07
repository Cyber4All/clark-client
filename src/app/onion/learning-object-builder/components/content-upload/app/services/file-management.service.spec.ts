import { FileInput } from "../upload/upload.component";
import { FileManagementService } from "./file-management.service";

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
            "Files with invalid names:\n- uploaded-folder/section/file&one.pdf\n- uploaded-folder/file#two.pdf",
        );
    });

    it("copies material objects using the learning-object storage prefix", async () => {
        const service = new FileManagementService(null, null, null);
        const request: any = {
            httpRequest: { headers: {} },
            on: jest.fn((_event: string, listener: () => void) => {
                listener();
                return request;
            }),
            promise: async () => undefined,
        };
        const copyObject = jest.fn(() => request);
        const deleteObject = jest.fn(() => ({
            promise: async () => undefined,
        }));
        (service as any).S3 = { copyObject, deleteObject };
        jest.spyOn(service as any, "configureS3Client").mockImplementation();
        jest.spyOn(service as any, "getCognitoIdentityId").mockResolvedValue(
            "identity",
        );

        const receipt = await service.copyMaterialObjects(
            {
                authorUsername: "author",
                learningObjectCuid: "cuid",
                learningObjectRevisionId: 3,
            },
            [
                {
                    sourcePath: "unit/guide one.pdf",
                    destinationPath: "archive/guide one.pdf",
                },
            ],
        );

        expect(copyObject).toHaveBeenCalledWith({
            Bucket: "clark-dev-file-uploads",
            CopySource:
                "clark-dev-file-uploads/identity/cuid/3/unit/guide%20one.pdf",
            Key: "identity/cuid/3/archive/guide one.pdf",
        });
        expect(request.on).toHaveBeenCalledWith("build", expect.any(Function));
        expect(request.httpRequest.headers).toEqual({ "If-None-Match": "*" });
        expect(receipt).toEqual({
            sourceKeys: ["identity/cuid/3/unit/guide one.pdf"],
            destinationKeys: ["identity/cuid/3/archive/guide one.pdf"],
        });
    });

    it("removes copied destinations when a later copy fails", async () => {
        const service = new FileManagementService(null, null, null);
        const copyObject = jest
            .fn()
            .mockReturnValueOnce({
                httpRequest: { headers: {} },
                on(_event: string, listener: () => void) {
                    listener();
                    return this;
                },
                promise: async () => undefined,
            })
            .mockReturnValueOnce({
                httpRequest: { headers: {} },
                on(_event: string, listener: () => void) {
                    listener();
                    return this;
                },
                promise: async () => Promise.reject(new Error("copy failed")),
            });
        const deleteObject = jest.fn(() => ({
            promise: async () => undefined,
        }));
        (service as any).S3 = { copyObject, deleteObject };
        jest.spyOn(service as any, "configureS3Client").mockImplementation();
        jest.spyOn(service as any, "getCognitoIdentityId").mockResolvedValue(
            "identity",
        );

        await expect(
            service.copyMaterialObjects(
                {
                    authorUsername: "author",
                    learningObjectCuid: "cuid",
                    learningObjectRevisionId: 3,
                },
                [
                    { sourcePath: "one.pdf", destinationPath: "new/one.pdf" },
                    { sourcePath: "two.pdf", destinationPath: "new/two.pdf" },
                ],
            ),
        ).rejects.toThrow("copy failed");
        expect(deleteObject).toHaveBeenCalledWith({
            Bucket: "clark-dev-file-uploads",
            Key: "identity/cuid/3/new/one.pdf",
        });
    });
});
