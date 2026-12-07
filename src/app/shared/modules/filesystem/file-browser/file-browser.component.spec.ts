import { BehaviorSubject } from "rxjs";

import { LearningObject } from "@entity";
import { DirectoryTree } from "../DirectoryTree";
import { FileBrowserComponent } from "./file-browser.component";

describe("FileBrowserComponent", () => {
    const material = (
        name: string,
        fullPath: string,
    ): LearningObject.Material.File => ({
        _id: name,
        name,
        fullPath,
        extension: name.split(".").pop(),
        fileType: "text/plain",
        date: "2026-12-07",
    });

    let component: FileBrowserComponent;
    let filesystem$: BehaviorSubject<DirectoryTree>;

    beforeEach(() => {
        const tree = new DirectoryTree();
        tree.addFiles([material("removed.txt", "folder/removed.txt")]);
        filesystem$ = new BehaviorSubject(tree);
        component = new FileBrowserComponent();
        component.filesystem$ = filesystem$;
        component.ngOnInit();
    });

    afterEach(() => component.ngOnDestroy());

    it("uses the rebuilt tree when navigating to the root after deleting a folder's last file", () => {
        component.openFolder("folder");

        const rebuiltTree = new DirectoryTree();
        rebuiltTree.addFiles([material("remaining.txt", "remaining.txt")]);
        filesystem$.next(rebuiltTree);
        component.handlePathChanged([]);

        expect(component.currentNode$.value.getFiles()).toEqual([
            expect.objectContaining({ name: "remaining.txt" }),
        ]);
        expect(component.currentNode$.value.getFolders()).toEqual([]);
    });

    it("clears the current view when the rebuilt tree is empty", () => {
        component.openFolder("folder");

        filesystem$.next(new DirectoryTree());

        expect(component.currentNode$.value.isEmpty()).toBe(true);
        expect(component.currentPath).toEqual([]);
    });
});
