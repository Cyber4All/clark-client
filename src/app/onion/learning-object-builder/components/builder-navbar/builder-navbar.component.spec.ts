import { waitForAsync, ComponentFixture, TestBed } from "@angular/core/testing";

import { BuilderNavbarComponent } from "./builder-navbar.component";
import { LearningObject } from "@entity";

import { ActivatedRoute, Router } from "@angular/router";
import { BehaviorSubject } from "rxjs";
import { AuthService } from "app/core/auth-module/auth.service";
import { CollectionService } from "app/core/collection-module/collections.service";
import { BundlingService } from "app/core/learning-object-module/bundling/bundling.service";
import { FileService } from "app/core/learning-object-module/file/file.service";
import { ToastrOvenService } from "app/shared/modules/toaster/notification.service";
import { BuilderStore } from "../../builder-store.service";
import { LearningObjectValidator } from "../../validators/learning-object.validator";

describe("BuilderNavbarComponent", () => {
    let component: BuilderNavbarComponent;
    let fixture: ComponentFixture<BuilderNavbarComponent>;

    beforeEach(waitForAsync(() => {
        TestBed.configureTestingModule({
            imports: [BuilderNavbarComponent],
            providers: [
                { provide: Router, useValue: {} },
                {
                    provide: ActivatedRoute,
                    useValue: { snapshot: { params: {} } },
                },
                { provide: AuthService, useValue: {} },
                { provide: ToastrOvenService, useValue: {} },
                { provide: CollectionService, useValue: {} },
                { provide: LearningObjectValidator, useValue: {} },
                { provide: BundlingService, useValue: {} },
                { provide: FileService, useValue: {} },
                {
                    provide: BuilderStore,
                    useValue: {
                        serviceInteraction$: new BehaviorSubject(false),
                        learningObjectEvent: new BehaviorSubject(undefined),
                    },
                },
            ],
        })
            .overrideComponent(BuilderNavbarComponent, {
                set: { template: "" },
            })
            .compileComponents();
    }));

    beforeEach(() => {
        fixture = TestBed.createComponent(BuilderNavbarComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("should create", () => {
        expect(component).toBeTruthy();
    });
});

describe("BuilderNavbarComponent document eligibility for Build with AI", () => {
    let component: BuilderNavbarComponent;

    const material = (extension: string): LearningObject.Material.File => ({
        _id: "507f1f77bcf86cd799439011",
        name: `Material.${extension}`,
        extension,
        fileType: "application/octet-stream",
        date: "2026-10-27",
    });

    beforeEach(() => {
        // Test eligibility without starting unrelated collection and save subscriptions.
        component = Object.create(BuilderNavbarComponent.prototype);
        component.learningObject = new LearningObject();
        component.showAgenticBuilder = false;
        component.learningObject.id = "507f1f77bcf86cd799439012";
    });

    it.each(["docx", "html", "md", "pdf", "pptx", "txt", "xlsx", "PDF"])(
        "enables generation for supported metadata extension %s",
        (extension) => {
            component.learningObject.materials.files = [material(extension)];
            expect(component.hasSupportedMaterials).toBe(true);
            expect(component.canOpenAiBuilder).toBe(true);
            component.toggleAgenticBuilder();
            expect(component.showAgenticBuilder).toBe(true);
        },
    );

    it.each(["flac", "mp3", "zip", "png", "doc", ""])(
        "keeps generation disabled for unsupported metadata extension %s",
        (extension) => {
            component.learningObject.materials.files = [material(extension)];
            expect(component.hasSupportedMaterials).toBe(false);
            component.toggleAgenticBuilder();
            expect(component.showAgenticBuilder).toBe(false);
        },
    );

    it("requires the learning object to be saved", () => {
        component.learningObject = new LearningObject();
        component.learningObject.materials.files = [material("pdf")];

        expect(component.canOpenAiBuilder).toBe(false);
    });

    it("requires a supported file even when material URLs exist", () => {
        component.learningObject.materials.urls = [
            { title: "Materials", url: "https://example.com/materials.pdf" },
        ];
        expect(component.hasSupportedMaterials).toBe(false);
    });

    it("handles an object that has not loaded yet", () => {
        const unloaded = Object.create(
            BuilderNavbarComponent.prototype,
        ) as BuilderNavbarComponent;
        expect(unloaded.hasSupportedMaterials).toBe(false);
    });

    it("allows mixed files and disables after the last supported file is removed", () => {
        component.learningObject.materials.files = [
            material("flac"),
            material("pdf"),
        ];
        expect(component.hasSupportedMaterials).toBe(true);
        component.learningObject.materials.files = [material("flac")];
        expect(component.hasSupportedMaterials).toBe(false);
    });
});
