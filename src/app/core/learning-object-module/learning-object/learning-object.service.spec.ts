import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { environment } from "@env/environment";
import { UserService } from "app/core/user-module/user.service";
import { LearningObject } from "@entity";
import { LearningObjectService } from "./learning-object.service";

describe("LearningObjectService", () => {
    let service: LearningObjectService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [
                LearningObjectService,
                { provide: UserService, useValue: {} },
            ],
        });
        service = TestBed.inject(LearningObjectService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it("selects the highest released version when requested", () => {
        service
            .getLearningObjectObservable({
                cuidInfo: { cuid: "object-cuid" },
                latestReleased: true,
            })
            .subscribe((object) => {
                expect(object).toBeInstanceOf(LearningObject);
                expect((object as LearningObject).version).toBe(4);
                expect((object as LearningObject).status).toBe(
                    LearningObject.Status.RELEASED,
                );
            });

        const request = httpMock.expectOne(
            `${environment.apiURL}/learning-objects/object-cuid`,
        );
        expect(request.request.method).toBe("GET");
        request.flush([
            {
                cuid: "object-cuid",
                version: 2,
                status: LearningObject.Status.RELEASED,
                name: "Older released object",
                description: "Description",
            },
            {
                cuid: "object-cuid",
                version: 5,
                status: LearningObject.Status.UNRELEASED,
                name: "Draft object",
                description: "Description",
            },
            {
                cuid: "object-cuid",
                version: 4,
                status: LearningObject.Status.RELEASED,
                name: "Latest released object",
                description: "Description",
            },
        ]);
    });

    it("keeps children as an array when the children request fails", () => {
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        let result: LearningObject | undefined;

        service
            .fetchLearningObjectWithResources(
                { cuidInfo: { cuid: "object-cuid", version: 1 } },
                ["children", "outcomes"],
            )
            .subscribe((object) => {
                result = object as LearningObject;
            });

        httpMock
            .expectOne(
                `${environment.apiURL}/learning-objects/object-cuid?version=1`,
            )
            .flush([
                {
                    cuid: "object-cuid",
                    version: 1,
                    status: LearningObject.Status.RELEASED,
                    name: "Object",
                    description: "Description",
                    resourceUris: {
                        children: "https://api.test/children",
                        outcomes: "https://api.test/outcomes",
                    },
                },
            ]);

        httpMock
            .expectOne("https://api.test/children")
            .error(new ProgressEvent("error"), { status: 0 });
        httpMock.expectOne("https://api.test/outcomes").flush([]);

        expect(result).toBeInstanceOf(LearningObject);
        expect(Array.isArray(result.children)).toBe(true);
        expect(result.children.length).toBe(0);
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("ignores non-array values assigned to children", () => {
        const object = new LearningObject();
        object.children = new Error("boom") as any;
        expect(object.children).toEqual([]);
    });
});
