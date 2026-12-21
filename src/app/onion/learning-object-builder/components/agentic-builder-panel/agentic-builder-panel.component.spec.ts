import {
    ComponentFixture,
    fakeAsync,
    flush,
    TestBed,
    tick,
} from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { BehaviorSubject, of, Subject } from "rxjs";
import { FileService } from "app/core/learning-object-module/file/file.service";
import { DocumentParserStatus } from "app/core/learning-object-module/file/file-processing-status.types";
import { LearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { ToastrOvenService } from "app/shared/modules/toaster/notification.service";
import { AgenticBuilderPanelComponent } from "./agentic-builder-panel.component";
import { AgenticBuilderSessionStorageService } from "./agentic-builder-session-storage.service";
import { BuilderStore } from "../../builder-store.service";

describe("AgenticBuilderPanelComponent", () => {
    let fixture: ComponentFixture<AgenticBuilderPanelComponent>;
    let component: AgenticBuilderPanelComponent;
    let store: any;
    let watchDocumentParsing: jest.Mock;
    let learningObjectService: { buildLearningObject: jest.Mock };

    beforeEach(async () => {
        window.sessionStorage.clear();
        watchDocumentParsing = jest.fn(() => of("success"));
        const learningObject: any = {
            id: "lo-1",
            cuid: "cuid-1",
            name: "Current name",
            description: "Current description",
            materials: {
                files: [
                    {
                        _id: "file-1",
                        name: "lesson.pdf",
                        extension: "pdf",
                        storageRevision: 1,
                    },
                ],
            },
        };
        const learningObjectEvent = new BehaviorSubject(learningObject);
        store = {
            learningObject,
            learningObjectEvent,
            setAgenticGeneration: jest.fn(),
            clearAgenticGeneration: jest.fn(),
            applyAgenticSuggestions: jest.fn(
                async (suggestions, acceptedFields, acceptedOutcomeIndexes) => {
                    if (acceptedFields.has("name")) {
                        learningObject.name = suggestions.name;
                    }
                    if (acceptedFields.has("description")) {
                        learningObject.description = suggestions.description;
                    }
                    for (const index of acceptedOutcomeIndexes) {
                        const outcome = suggestions.learningOutcomes[index];
                        learningObject.outcomes = [
                            ...(learningObject.outcomes || []),
                            outcome,
                        ];
                    }
                    learningObjectEvent.next(learningObject);
                },
            ),
        };
        learningObjectService = {
            buildLearningObject: jest.fn(async (_id, request) => {
                if (request.fields[0] === "name") {
                    return {
                        name: `Name ${learningObjectService.buildLearningObject.mock.calls.length}`,
                    };
                }
                if (request.fields[0] === "description") {
                    return {
                        description: `Description ${learningObjectService.buildLearningObject.mock.calls.length}`,
                    };
                }
                return {
                    learningOutcomes: [
                        { bloom: "apply", verb: "apply", text: "Outcome" },
                    ],
                };
            }),
        };

        await TestBed.configureTestingModule({
            imports: [AgenticBuilderPanelComponent],
            providers: [
                { provide: BuilderStore, useValue: store },
                AgenticBuilderSessionStorageService,
                {
                    provide: FileService,
                    useValue: { watchDocumentParsing },
                },
                {
                    provide: LearningObjectService,
                    useValue: learningObjectService,
                },
                {
                    provide: ToastrOvenService,
                    useValue: { error: jest.fn(), warning: jest.fn() },
                },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AgenticBuilderPanelComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        expect(watchDocumentParsing).not.toHaveBeenCalled();
        fixture.componentRef.setInput("open", true);
        fixture.detectChanges();
    });

    it("does not restart settled files while the panel remains open", () => {
        component.open = true;

        expect(watchDocumentParsing).toHaveBeenCalledTimes(1);
        expect(component.materialsReady).toBe(true);
    });

    it.each([
        ["success", "Ready", ".far.fa-check-circle"],
        ["processing", "Parsing…", ".fas.fa-circle-notch.fa-spin"],
        ["failure", "Failed", ".fas.fa-times"],
    ] as const)(
        "shows the %s tooltip on hover",
        fakeAsync((status, label, icon) => {
            component.open = false;
            watchDocumentParsing.mockReturnValueOnce(of(status));
            component.open = true;
            fixture.detectChanges();

            const indicatorElement = fixture.debugElement.query(
                By.css(".agentic-builder-panel__parsing-icon"),
            );
            const indicator = indicatorElement.nativeElement as HTMLElement;
            const tooltip = `.tooltip[aria-label="${label}"]`;
            expect(indicator.querySelector(icon)).not.toBeNull();
            expect(
                indicator.querySelector(".visually-hidden")?.textContent,
            ).toBe(label);
            expect(document.body.querySelector(tooltip)).toBeNull();

            indicatorElement.triggerEventHandler("mouseenter");
            tick();
            expect(document.body.querySelector(tooltip)).not.toBeNull();

            indicatorElement.triggerEventHandler(
                "mouseleave",
                new MouseEvent("mouseleave"),
            );
            flush();
            expect(document.body.querySelector(tooltip)).toBeNull();
        }),
    );

    it("replaces a rendered spinner when parsing becomes ready", () => {
        component.open = false;
        const status = new Subject<DocumentParserStatus>();
        watchDocumentParsing.mockReturnValueOnce(status);
        component.open = true;
        fixture.detectChanges();

        const panel = fixture.nativeElement as HTMLElement;
        const spinner = panel.querySelector(".fa-spin")!;
        const renderedSpinner = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg",
        );
        renderedSpinner.classList.add("fa-spin");
        spinner.replaceWith(renderedSpinner);

        status.next("success");
        fixture.detectChanges();

        expect(panel.contains(renderedSpinner)).toBe(false);
        expect(panel.querySelector(".fa-spin")).toBeNull();
        expect(
            panel.querySelector('[data-status="success"] .fa-check-circle'),
        ).not.toBeNull();
        expect(
            panel.querySelector<HTMLButtonElement>("footer button")?.disabled,
        ).toBe(false);
    });

    it("waits for all files before generation and keeps per-file progress in review", async () => {
        component.open = false;
        store.learningObject.materials.files.push({
            _id: "file-2",
            name: "lesson.pdf",
            fullPath: "/appendices/activities/week-one/lesson.pdf",
            extension: "pdf",
            storageRevision: 1,
        });
        const secondFile = new Subject<DocumentParserStatus>();
        watchDocumentParsing
            .mockReturnValueOnce(of("partial_success"))
            .mockReturnValueOnce(secondFile);
        component.open = true;
        secondFile.next("processing");
        fixture.detectChanges();

        const panel = fixture.nativeElement as HTMLElement;
        const topFolder = panel.querySelector("details")!;
        expect(topFolder.querySelector("summary")?.textContent).toBe(
            "appendices",
        );
        expect(
            Array.from(
                topFolder.querySelectorAll("summary"),
                (summary) => summary.textContent,
            ),
        ).toEqual(["appendices", "activities", "week-one"]);
        const nestedFile = topFolder.querySelector(
            ".agentic-builder-panel__parsing-file",
        );
        expect(nestedFile?.textContent).toContain("lesson.pdf");
        expect(
            fixture.nativeElement.querySelector(
                '[data-status="partial_success"] .fa-exclamation-circle',
            ),
        ).not.toBeNull();
        expect(
            fixture.nativeElement.querySelector(
                '[data-status="processing"] .fas.fa-circle-notch.fa-spin',
            ),
        ).not.toBeNull();
        expect(
            fixture.nativeElement.querySelector("footer button").disabled,
        ).toBe(true);
        await component.generateSelected();
        await component.generateMoreSuggestions("name");
        expect(
            learningObjectService.buildLearningObject,
        ).not.toHaveBeenCalled();

        secondFile.next("failure");
        fixture.detectChanges();
        expect(
            fixture.nativeElement.querySelector(
                '[data-status="failure"] .fas.fa-times',
            ),
        ).not.toBeNull();
        expect(component.materialsReady).toBe(true);
        expect(
            fixture.nativeElement.querySelector("footer button").disabled,
        ).toBe(false);

        topFolder.open = false;
        topFolder.dispatchEvent(new Event("toggle"));
        fixture.detectChanges();
        expect(
            topFolder.querySelector(".agentic-builder-panel__parsing-file"),
        ).toBeNull();

        await component.generateSelected();
        fixture.detectChanges();
        expect(component.reviewing).toBe(true);
        const materials = fixture.nativeElement.querySelector(
            ".agentic-builder-panel__review-content .agentic-builder-panel__parsing",
        ) as HTMLElement;
        const reviewFolder = materials.querySelector("details")!;
        expect(reviewFolder.open).toBe(false);
        expect(
            materials.querySelector('[data-status="partial_success"]'),
        ).not.toBeNull();
        reviewFolder.open = true;
        reviewFolder.dispatchEvent(new Event("toggle"));
        fixture.detectChanges();
        expect(
            materials.querySelectorAll(".agentic-builder-panel__parsing-file"),
        ).toHaveLength(2);
        expect(
            materials.querySelector('[data-status="failure"] .fa-times'),
        ).not.toBeNull();
    });

    it("remembers collapsed folders after closing and reopening the sidebar", () => {
        const panel = fixture.nativeElement as HTMLElement;
        store.learningObject.materials.files[0].fullPath =
            "/appendices/week-one/lesson.pdf";
        fixture.componentRef.setInput("open", false);
        fixture.detectChanges();
        fixture.componentRef.setInput("open", true);
        fixture.detectChanges();

        const nestedFolder =
            panel.querySelector<HTMLDetailsElement>("details details")!;
        nestedFolder.open = false;
        nestedFolder.dispatchEvent(new Event("toggle"));
        fixture.detectChanges();
        panel
            .querySelector<HTMLButtonElement>(".agentic-builder-panel__close")!
            .click();
        fixture.componentRef.setInput("open", false);
        fixture.detectChanges();
        expect(panel.querySelector("details")).toBeNull();

        fixture.componentRef.setInput("open", true);
        fixture.detectChanges();
        expect(panel.querySelector("details")?.open).toBe(true);
        const reopenedFolder =
            panel.querySelector<HTMLDetailsElement>("details details")!;
        expect(reopenedFolder.open).toBe(false);
        expect(
            reopenedFolder.querySelector(
                ".agentic-builder-panel__parsing-file",
            ),
        ).toBeNull();

        reopenedFolder.open = true;
        reopenedFolder.dispatchEvent(new Event("toggle"));
        fixture.detectChanges();
        expect(
            reopenedFolder.querySelector('[data-status="success"]'),
        ).not.toBeNull();
    });

    it.each(["failure", "unavailable"] as const)(
        "keeps suggestions disabled when the only file reports %s",
        (status) => {
            component.open = false;
            watchDocumentParsing.mockReturnValueOnce(of(status));
            component.open = true;
            expect(component.materialsReady).toBe(false);
        },
    );

    it("clears stale statuses when a revision changes and starts again on reopen", () => {
        watchDocumentParsing.mockClear();
        const closed = jest.fn();
        component.closed.subscribe(closed);
        store.learningObject.materials.files[0].storageRevision = 2;
        store.learningObjectEvent.next(store.learningObject);

        expect(closed).toHaveBeenCalledTimes(1);
        expect(component.materialsReady).toBe(false);
        expect(watchDocumentParsing).not.toHaveBeenCalled();

        component.open = true;
        expect(watchDocumentParsing).toHaveBeenCalledWith(
            "lo-1",
            expect.objectContaining({ storageRevision: 2 }),
        );
    });

    it.each([
        [
            "TCP/IP Model Security: Layers, Protocols, and Network Defense",
            "TCP-IP Model Security: Layers, Protocols, and Network Defense",
        ],
        ['  "TCP\\IP" * Security  ', "TCP-IP Security"],
    ])(
        "normalizes generated names before review and apply: %s",
        async (name, expected) => {
            learningObjectService.buildLearningObject.mockResolvedValueOnce({
                name,
            });

            await component.generateMoreSuggestions("name");
            expect(component.nameSuggestion).toBe(expected);
            await component.useSelectedName();

            expect(store.applyAgenticSuggestions).toHaveBeenCalledWith(
                { name: expected },
                new Set(["name"]),
                new Set(),
            );
        },
    );

    it("rejects generated names that become empty after normalization", async () => {
        learningObjectService.buildLearningObject.mockResolvedValueOnce({
            name: '* " *',
        });

        await component.generateMoreSuggestions("name");

        expect(component.nameSuggestion).toBeNull();
        expect(component.sectionErrors.name).toContain("empty or invalid");
        expect(store.applyAgenticSuggestions).not.toHaveBeenCalled();
    });

    it("reports when the generated name matches the current name", async () => {
        learningObjectService.buildLearningObject.mockResolvedValue({
            name: "Current name",
        });

        await component.generateMoreSuggestions("name");

        expect(component.nameSuggestion).toBeNull();
        expect(component.sectionErrors.name).toBe(
            "I can only come up with the same name. Try editing the name yourself.",
        );
        expect(component.loading.name).toBe(false);
    });

    it("normalizes a cached title when restoring suggestions", async () => {
        await component.generateMoreSuggestions("name");
        const key = "clark.agentic-builder.suggestions.cuid-1";
        const saved = JSON.parse(window.sessionStorage.getItem(key)!);
        saved.nameSuggestion = "TCP/IP Model Security";
        window.sessionStorage.setItem(key, JSON.stringify(saved));

        const restored = TestBed.createComponent(AgenticBuilderPanelComponent);

        expect(restored.componentInstance.nameSuggestion).toBe(
            "TCP-IP Model Security",
        );
        restored.destroy();
    });

    it("requests one name, three descriptions, and appends outcomes for selected types", async () => {
        await component.generateSelected();

        const nameRequests =
            learningObjectService.buildLearningObject.mock.calls.filter(
                ([, request]) => request.fields[0] === "name",
            );
        const descriptionRequests =
            learningObjectService.buildLearningObject.mock.calls.filter(
                ([, request]) => request.fields[0] === "description",
            );

        expect(nameRequests).toHaveLength(1);
        expect(descriptionRequests).toHaveLength(3);
        expect(component.nameSuggestion).toBeTruthy();
        expect(component.descriptionOptions).toHaveLength(3);
        expect(component.outcomeSuggestions).toHaveLength(1);
        expect(component.reviewing).toBe(true);
        expect(component.hasGeneratedSuggestions).toBe(true);
        expect(store.learningObject.name).toBe("Current name");
        expect(store.learningObject.description).toBe("Current description");
        const serializedState = window.sessionStorage.getItem(
            "clark.agentic-builder.suggestions.cuid-1",
        );
        expect(serializedState).not.toBeNull();
        const savedState = JSON.parse(serializedState ?? "{}");
        expect(savedState.nameSuggestion).toBe(component.nameSuggestion);
        expect(savedState.descriptionOptions).toHaveLength(3);
        expect(savedState.outcomeSuggestions).toHaveLength(1);
    });

    it("restores saved suggestions when the panel is recreated for the same CUID", async () => {
        await component.generateSelected();

        const restoredFixture = TestBed.createComponent(
            AgenticBuilderPanelComponent,
        );
        const restoredComponent = restoredFixture.componentInstance;
        restoredFixture.detectChanges();

        expect(restoredComponent.nameSuggestion).toBe(component.nameSuggestion);
        expect(restoredComponent.descriptionOptions).toEqual(
            component.descriptionOptions,
        );
        expect(restoredComponent.outcomeSuggestions).toEqual(
            component.outcomeSuggestions,
        );
        expect(restoredComponent.reviewing).toBe(true);
    });

    it("clears the previous CUID and its suggestions when the learning object changes", async () => {
        await component.generateSelected();
        expect(
            window.sessionStorage.getItem(
                "clark.agentic-builder.suggestions.cuid-1",
            ),
        ).not.toBeNull();

        const nextLearningObject = {
            id: "lo-2",
            cuid: "cuid-2",
            name: "Another object",
            description: "Another description",
        };
        store.learningObject = nextLearningObject;
        store.learningObjectEvent.next(nextLearningObject);

        expect(
            window.sessionStorage.getItem(
                "clark.agentic-builder.suggestions.cuid-1",
            ),
        ).toBeNull();
        expect(component.nameSuggestion).toBeNull();
        expect(component.reviewing).toBe(false);
    });

    it("replaces the previous name suggestion without changing the description position", async () => {
        component.nameSuggestion = "Existing name";
        component.descriptionOptions = ["First", "Second"];
        component.descriptionIndex = 1;
        const previousDescriptionCalls =
            learningObjectService.buildLearningObject.mock.calls.length;

        await component.generateMoreSuggestions("name");

        expect(component.nameSuggestion).not.toBe("Existing name");
        expect(component.descriptionIndex).toBe(1);
        expect(
            learningObjectService.buildLearningObject.mock.calls.length -
                previousDescriptionCalls,
        ).toBe(1);
    });

    it("prevents duplicate generation for a section while allowing another section to generate", async () => {
        const nameBatch = component.generateMoreSuggestions("name");
        const duplicateNameBatch = component.generateMoreSuggestions("name");
        const descriptionBatch =
            component.generateMoreSuggestions("description");

        expect(component.loading.name).toBe(true);
        expect(component.loading.description).toBe(true);
        expect(learningObjectService.buildLearningObject).toHaveBeenCalledTimes(
            4,
        );
        await Promise.all([nameBatch, duplicateNameBatch, descriptionBatch]);
    });

    it("applies the current name suggestion and clears an outdated applied marker", async () => {
        component.nameSuggestion = "Suggested name";

        await component.useSelectedName();

        expect(store.learningObject.name).toBe("Suggested name");
        expect(component.nameSuggestion).toBe("Suggested name");
        expect(component.appliedName).toBe(true);

        store.learningObject.name = "Manually edited name";
        store.learningObjectEvent.next(store.learningObject);
        expect(component.appliedName).toBe(false);
    });

    it("applies the viewed description and keeps the carousel options", async () => {
        component.descriptionOptions = ["Description one", "Description two"];
        component.descriptionIndex = 1;

        await component.useCurrentDescription();

        expect(store.learningObject.description).toBe("Description two");
        expect(component.descriptionOptions).toEqual([
            "Description one",
            "Description two",
        ]);
        expect(component.appliedDescriptionIndex).toBe(1);

        store.learningObject.description = "Manually edited description";
        store.learningObjectEvent.next(store.learningObject);
        expect(component.appliedDescriptionIndex).toBeNull();
    });

    it("rejects descriptions over 1,500 characters without losing existing options", async () => {
        component.descriptionOptions = ["Existing description"];
        learningObjectService.buildLearningObject.mockResolvedValue({
            description: "x".repeat(1501),
        });

        await component.generateMoreSuggestions("description");

        expect(component.descriptionOptions).toEqual(["Existing description"]);
        expect(component.sectionErrors.description).toContain("invalid");
        expect(component.loading.description).toBe(false);
    });

    it("keeps existing name options when every additional request fails", async () => {
        component.nameSuggestion = "Existing name";
        learningObjectService.buildLearningObject.mockRejectedValue(
            new Error("request failed"),
        );

        await component.generateMoreSuggestions("name");

        expect(component.nameSuggestion).toBe("Existing name");
        expect(component.sectionErrors.name).toContain(
            "could not be generated",
        );
    });

    it("does not remove an option when applying its save fails", async () => {
        component.nameSuggestion = "Keep this option";
        store.applyAgenticSuggestions.mockRejectedValueOnce(
            new Error("save failed"),
        );

        await component.useSelectedName();

        expect(component.nameSuggestion).toBe("Keep this option");
        expect(component.appliedName).toBe(false);
    });

    it("keeps the outcomes section available after decisions and appends generated outcomes", async () => {
        component.hasGeneratedOutcomes = true;
        component.outcomeSuggestions = [
            { bloom: "apply", verb: "apply", text: "First outcome" },
        ];
        component.rejectOutcome(0);
        expect(component.outcomeSuggestions).toHaveLength(0);
        expect(component.hasGeneratedOutcomes).toBe(true);

        await component.generateMoreSuggestions("learningOutcomes");
        expect(component.outcomeSuggestions).toHaveLength(1);
    });

    it("preserves review state when the modal closes", () => {
        component.reviewing = false;
        component.hasGeneratedSuggestions = true;
        component.nameSuggestion = "Pending name";
        component.close();

        expect(component.reviewing).toBe(true);
        expect(component.nameSuggestion).toBe("Pending name");
    });

    it("uses accept suggestion check buttons for name and description and disables them while generating", () => {
        component.reviewing = true;
        component.nameSuggestion = "Suggested name";
        component.descriptionOptions = ["Suggested description"];
        fixture.detectChanges();

        const nameCheck = fixture.nativeElement.querySelector(
            ".name-suggestion .suggestion-check",
        ) as HTMLButtonElement;
        const descriptionCheck = fixture.nativeElement.querySelector(
            ".description-carousel .suggestion-check",
        ) as HTMLButtonElement;
        expect(nameCheck.getAttribute("tip")).toBe("Accept suggestion");
        expect(descriptionCheck.getAttribute("tip")).toBe("Accept suggestion");

        component.loading.name = true;
        component.loading.description = true;
        fixture.detectChanges();
        expect(nameCheck.disabled).toBe(true);
        expect(descriptionCheck.disabled).toBe(true);
    });

    it("shows every suggestion section and a generate action for unselected types", async () => {
        component.selectedFields = {
            name: true,
            description: false,
            learningOutcomes: false,
        };
        await component.generateSelected();
        fixture.detectChanges();

        expect(
            fixture.nativeElement.querySelectorAll(".suggestion-section"),
        ).toHaveLength(3);
        expect(component.nameSuggestion).toBeTruthy();
        expect(component.descriptionOptions).toHaveLength(0);
        expect(component.outcomeSuggestions).toHaveLength(0);
        expect(
            fixture.nativeElement.querySelector(
                '[aria-label="Generate description suggestions"]',
            ),
        ).not.toBeNull();
        expect(
            fixture.nativeElement.querySelector(
                '[aria-label="Generate learning outcome suggestions"]',
            ),
        ).not.toBeNull();
    });

    it("keeps Generate suggestions and Close in the footer and removes the header close button", () => {
        const footer = fixture.nativeElement.querySelector(
            ".agentic-builder-panel__footer",
        ) as HTMLElement;

        expect(footer.textContent).toContain("Generate suggestions");
        expect(footer.textContent).toContain("Close");
        expect(
            fixture.nativeElement.querySelector(
                ".agentic-builder-panel__header button",
            ),
        ).toBeNull();
    });
});
