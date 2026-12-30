import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { of } from "rxjs";
import { NavbarService } from "app/core/client-module/navbar.service";
import { AuthService } from "app/core/auth-module/auth.service";
import { ChangelogService } from "app/core/learning-object-module/changelog/changelog.service";
import { ToastrOvenService } from "app/shared/modules/toaster/notification.service";
import { SubmissionsService } from "app/core/learning-object-module/submissions/submissions.service";
import { LearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { SearchService } from "app/core/learning-object-module/search/search.service";
import { EditorialService } from "app/core/learning-object-module/editorial.service";
import { DashboardComponent } from "./dashboard.component";

jest.mock("./components/list/list.component", () => ({
    ListComponent: class {},
}));
jest.mock(
    "./components/side-panel-content/side-panel-content.component",
    () => ({ SidePanelContentComponent: class {} }),
);
jest.mock("../shared/submit/submit.component", () => ({
    SubmitComponent: class {},
}));

describe("DashboardComponent", () => {
    let component: DashboardComponent;
    let fixture: ComponentFixture<DashboardComponent>;

    const search = jest.fn();

    beforeEach(() => {
        search.mockReset().mockResolvedValue({ learningObjects: [], total: 0 });
        TestBed.configureTestingModule({
            imports: [DashboardComponent],
            providers: [
                { provide: ActivatedRoute, useValue: { queryParams: of({}) } },
                { provide: AuthService, useValue: { username: "alice" } },
                { provide: NavbarService, useValue: { hide: jest.fn() } },
                {
                    provide: SearchService,
                    useValue: { getUsersLearningObjects: search },
                },
                ...[
                    Router,
                    LearningObjectService,
                    ChangelogService,
                    ToastrOvenService,
                    SubmissionsService,
                    EditorialService,
                ].map((provide) => ({ provide, useValue: {} })),
            ],
        }).overrideComponent(DashboardComponent, {
            set: { imports: [], template: "" },
        });
        fixture = TestBed.createComponent(DashboardComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("combines draft filters with text and keeps the full released list on clear", () => {
        expect(search).toHaveBeenCalledTimes(2);
        component.performSearch(" micro ");
        component.applyFilters(new Map([["waiting", true]]));
        expect(search).toHaveBeenLastCalledWith("alice", {
            draftsOnly: true,
            text: "micro",
            status: ["waiting"],
            limit: 1000,
        });
        component.performSearch("");
        expect(search).toHaveBeenCalledWith("alice", {
            status: "released",
            text: "",
            limit: 1000,
        });
        expect(search).toHaveBeenLastCalledWith("alice", {
            draftsOnly: true,
            text: "",
            status: ["waiting"],
            limit: 1000,
        });
        component.applyFilters(new Map());
        expect(search).toHaveBeenLastCalledWith("alice", {
            draftsOnly: true,
            text: "",
            limit: 1000,
        });
    });

    it("ignores out-of-order results on both tabs", async () => {
        let finish!: (value: unknown) => void;
        const slow = new Promise((resolve) => (finish = resolve));
        search.mockReturnValueOnce(slow).mockReturnValueOnce(slow);
        const previous = component.performSearch("old");
        search.mockResolvedValue({ learningObjects: [{ name: "new" }] });
        await component.performSearch("new");
        finish({ learningObjects: [{ name: "old" }] });
        await previous;
        expect(component.releasedLearningObjects[0].name).toBe("new");
        expect(component.workingLearningObjects[0].name).toBe("new");
    });

    it("should create", () => {
        expect(component).toBeTruthy();
    });
});
