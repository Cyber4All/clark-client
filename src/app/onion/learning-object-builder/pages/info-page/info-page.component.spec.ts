import { NgFor, NgIf } from "@angular/common";
import { NO_ERRORS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { LearningObject } from "@entity";
import { BehaviorSubject, of } from "rxjs";
import { LearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { DropdownFilterComponent } from "../../../../shared/components/dropdown-filter/dropdown-filter.component";
import { BuilderStore, BUILDER_ACTIONS } from "../../builder-store.service";
import { LearningObjectValidator } from "../../validators/learning-object.validator";
import { InfoPageComponent } from "./info-page.component";
import { MetadataComponent } from "./metadata/metadata.component";

describe("InfoPageComponent length", () => {
    const Length = LearningObject.Length;
    const parent = { id: "parent", length: Length.UNIT, contributors: [] };
    const moduleChild = { name: "Network Basics", length: Length.MODULE };
    const nano = { name: "Ports", length: Length.NANOMODULE };
    let fixture: ComponentFixture<InfoPageComponent>;
    let object$: BehaviorSubject<typeof parent>;
    let getChildren: jest.Mock;
    let getParents: jest.Mock;
    let execute: jest.Mock;

    beforeEach(async () => {
        object$ = new BehaviorSubject(parent);
        getParents = jest.fn().mockResolvedValue([]);
        getChildren = jest.fn().mockResolvedValue([]);
        execute = jest.fn();
        await TestBed.configureTestingModule({
            imports: [InfoPageComponent],
            providers: [
                {
                    provide: BuilderStore,
                    useValue: {
                        learningObjectEvent: object$,
                        getChildren,
                        execute,
                        agenticGenerationState$: of({
                            name: false,
                            description: false,
                        }),
                    },
                },
                {
                    provide: LearningObjectValidator,
                    useValue: { get: () => undefined },
                },
                {
                    provide: LearningObjectService,
                    useValue: { getLearningObjectParents: getParents },
                },
            ],
        })
            .overrideComponent(InfoPageComponent, {
                set: {
                    imports: [
                        NgIf,
                        NgFor,
                        MetadataComponent,
                        DropdownFilterComponent,
                    ],
                    schemas: [NO_ERRORS_SCHEMA],
                },
            })
            .compileComponents();
        fixture = TestBed.createComponent(InfoPageComponent);
    });

    async function render() {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    function trigger(): HTMLButtonElement {
        return fixture.nativeElement.querySelector(".dropdown-filter__trigger");
    }

    function options(): HTMLButtonElement[] {
        trigger().click();
        fixture.detectChanges();
        return Array.from(
            fixture.nativeElement.querySelectorAll(".dropdown-filter__option"),
        );
    }

    function select(length: LearningObject.Length) {
        fixture.componentInstance.updateLength({
            selectedValues: [length],
            selectedItems: [],
        });
    }

    it("blocks equal and longer lengths in a separate child Builder while allowing valid autosaves", async () => {
        object$.next({ ...parent, id: "child", length: Length.MICROMODULE });
        getParents.mockResolvedValue([
            { name: "Security", length: Length.COURSE },
            { name: "Networking", length: Length.UNIT },
            { name: "Protocols", length: Length.UNIT },
        ]);
        getChildren.mockResolvedValue([nano]);
        await render();
        expect(getParents).toHaveBeenCalledWith("child");
        expect(fixture.nativeElement.textContent).toContain(
            "shorter than Networking (Unit), Protocols (Unit)",
        );
        expect(fixture.nativeElement.textContent).toContain(
            "longer than Ports (Nanomodule)",
        );
        const buttons = options();
        expect(buttons.map((button) => button.disabled)).toEqual([
            true,
            false,
            false,
            true,
            true,
        ]);
        expect(
            buttons[4].parentElement.getAttribute("aria-description"),
        ).toContain("Security (Course)");
        buttons[3].click();
        select(Length.UNIT);
        select(Length.COURSE);
        expect(execute).not.toHaveBeenCalled();
        expect(fixture.componentInstance.selectedLength).toBe(
            Length.MICROMODULE,
        );
        buttons[2].click();
        expect(execute.mock.calls).toEqual([
            [BUILDER_ACTIONS.MUTATE_OBJECT, { length: Length.MODULE }],
        ]);
    });

    it("rechecks parent constraints on tab focus without refetching on metadata edits", async () => {
        object$.next({ ...parent, length: Length.NANOMODULE });
        await render();
        object$.next({ ...object$.value });
        expect(getParents).toHaveBeenCalledTimes(1);
        getParents.mockResolvedValue([
            { name: "Basics", length: Length.MICROMODULE },
        ]);
        window.dispatchEvent(new Event("focus"));
        select(Length.UNIT);
        await render();
        expect(getParents).toHaveBeenCalledTimes(2);
        expect(options().map((button) => button.disabled)).toEqual([
            false,
            true,
            true,
            true,
            true,
        ]);
        select(Length.MICROMODULE);
        expect(execute).not.toHaveBeenCalled();
    });

    it("blocks length changes if parents fail to load and accepts a correction after retry", async () => {
        getParents
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValue([moduleChild]);
        await render();
        expect(trigger().disabled).toBe(true);
        select(Length.COURSE);
        expect(execute).not.toHaveBeenCalled();
        fixture.nativeElement.querySelector("[role=status] button").click();
        await render();
        expect(trigger().textContent).toContain("Unit");
        expect(options().map((button) => button.disabled)).toEqual([
            false,
            false,
            true,
            true,
            true,
        ]);
        select(Length.MICROMODULE);
        expect(execute).toHaveBeenCalledWith(BUILDER_ACTIONS.MUTATE_OBJECT, {
            length: Length.MICROMODULE,
        });
    });

    it("shows only children blocking each length on hover and focus", async () => {
        getChildren.mockResolvedValue([nano, moduleChild]);
        await render();
        const buttons = options();
        const nanoRow = buttons[0].parentElement;
        const moduleRow = buttons[2].parentElement;
        nanoRow.dispatchEvent(new MouseEvent("mouseenter"));
        await fixture.whenStable();
        expect(
            document.body.querySelector(".tooltip")?.getAttribute("aria-label"),
        ).toBe(
            "This learning object must be longer than Ports (Nanomodule), Network Basics (Module).",
        );
        nanoRow.dispatchEvent(new MouseEvent("mouseleave"));
        await fixture.whenStable();
        moduleRow.focus();
        await fixture.whenStable();
        expect(
            document.body.querySelector(".tooltip")?.getAttribute("aria-label"),
        ).toBe(
            "This learning object must be longer than Network Basics (Module).",
        );
        expect(buttons[3].parentElement.hasAttribute("aria-description")).toBe(
            false,
        );
        moduleRow.blur();
        await fixture.whenStable();
    });

    it("explains the longest child and rejects blocked changes before autosave", async () => {
        getChildren.mockResolvedValue([
            nano,
            { ...moduleChild, readOnly: true },
        ]);
        await render();
        expect(fixture.nativeElement.textContent).toContain(
            "Network Basics (Module)",
        );
        expect(fixture.nativeElement.textContent).toContain(
            "move or unlink that child in the Hierarchy tab",
        );
        const buttons = options();
        expect(buttons.map((b) => b.disabled)).toEqual([
            true,
            true,
            true,
            false,
            false,
        ]);
        buttons[2].click();
        select(Length.MICROMODULE);
        expect(fixture.componentInstance.selectedLength).toBe(Length.UNIT);
        expect(execute).not.toHaveBeenCalled();
        object$.next({ ...parent, length: Length.COURSE });
        expect(fixture.componentInstance.selectedLength).toBe(Length.COURSE);
        expect(getChildren).toHaveBeenCalledTimes(1);
    });

    it("keeps an invalid saved length visible and permits correction above tied children", async () => {
        object$.next({ ...parent, length: Length.NANOMODULE });
        getChildren.mockResolvedValue([
            moduleChild,
            { ...moduleChild, name: "Protocols" },
        ]);
        await render();
        expect(trigger().textContent).toContain("Nanomodule");
        expect(fixture.nativeElement.textContent).toContain(
            "Network Basics (Module), Protocols (Module)",
        );
        expect(execute).not.toHaveBeenCalled();
        options()[3].click();
        expect(execute).toHaveBeenCalledWith(BUILDER_ACTIONS.MUTATE_OBJECT, {
            length: Length.UNIT,
        });
    });

    it("rechecks on return from Hierarchy and saves only the valid length", async () => {
        getChildren
            .mockResolvedValueOnce([moduleChild, nano])
            .mockResolvedValue([nano]);
        await render();
        fixture.destroy();
        fixture = TestBed.createComponent(InfoPageComponent);
        await render();
        const buttons = options();
        expect(buttons.map((b) => b.disabled)).toEqual([
            true,
            false,
            false,
            false,
            false,
        ]);
        expect(fixture.nativeElement.textContent).toContain(
            "Ports (Nanomodule)",
        );
        buttons[1].click();
        expect(execute.mock.calls).toEqual([
            [BUILDER_ACTIONS.MUTATE_OBJECT, { length: Length.MICROMODULE }],
        ]);
        object$.next({ ...parent, length: Length.MICROMODULE });
        fixture.destroy();
        fixture = TestBed.createComponent(InfoPageComponent);
        await render();
        expect(trigger().textContent).toContain("Micromodule");
        expect(options()[0].disabled).toBe(true);
    });

    it.each(["parent", ""])(
        "allows all lengths without children (id=%s)",
        async (id) => {
            object$.next({ ...parent, id });
            await render();
            expect(getChildren).toHaveBeenCalledTimes(id ? 1 : 0);
            expect(getParents).toHaveBeenCalledTimes(id ? 1 : 0);
            expect(options().map((b) => b.disabled)).toEqual([
                false,
                false,
                false,
                false,
                false,
            ]);
        },
    );

    it("blocks only length while loading and on failure, then retries", async () => {
        getChildren.mockRejectedValueOnce(new Error("offline"));
        fixture.detectChanges();
        expect(trigger().disabled).toBe(true);
        select(Length.MODULE);
        await render();
        expect(trigger().disabled).toBe(true);
        expect(trigger().textContent).toContain("Unit");
        expect(
            fixture.nativeElement.querySelector(".name-field").disabled,
        ).toBe(false);
        expect(fixture.nativeElement.textContent).toContain(
            "couldn’t check parent and child lengths",
        );
        select(Length.MODULE);
        expect(execute).not.toHaveBeenCalled();
        fixture.nativeElement.querySelector("[role=status] button").click();
        await render();
        expect(getChildren).toHaveBeenCalledTimes(2);
        expect(trigger().disabled).toBe(false);
    });

    it("ignores a late response after switching objects", async () => {
        let resolve: (children: (typeof moduleChild)[]) => void;
        getChildren.mockReturnValueOnce(
            new Promise((done) => (resolve = done)),
        );
        fixture.detectChanges();
        object$.next({ ...parent, id: "other", length: Length.MODULE });
        await render();
        resolve([moduleChild]);
        await render();
        expect(trigger().textContent).toContain("Module -");
        expect(options()[0].disabled).toBe(false);
    });
});
