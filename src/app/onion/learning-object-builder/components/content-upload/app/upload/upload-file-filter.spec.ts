import { filterUploadFiles } from "./upload-file-filter";

describe("filterUploadFiles", () => {
    it("removes macOS .DS_Store files from nested folder uploads", () => {
        const files = [
            { name: ".DS_Store", fullPath: "course/.DS_Store" },
            { name: "lesson.txt", fullPath: "course/lesson.txt" },
        ];

        expect(filterUploadFiles(files)).toEqual([files[1]]);
    });

    it("preserves files whose names merely contain .DS_Store", () => {
        const files = [
            { name: "notes.DS_Store.txt", fullPath: "notes.DS_Store.txt" },
        ];

        expect(filterUploadFiles(files)).toEqual(files);
    });
});
