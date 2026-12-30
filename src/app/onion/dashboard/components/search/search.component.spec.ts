import {
    fakeAsync,
    tick,
    waitForAsync,
    ComponentFixture,
    TestBed,
} from "@angular/core/testing";

import { SearchComponent } from "./search.component";

describe("SearchComponent", () => {
    let component: SearchComponent;
    let fixture: ComponentFixture<SearchComponent>;

    beforeEach(waitForAsync(() => {
        TestBed.configureTestingModule({
            imports: [SearchComponent],
            teardown: { destroyAfterEach: false },
        }).compileComponents();
    }));

    beforeEach(() => {
        fixture = TestBed.createComponent(SearchComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("only emits after typing and emits an empty search on clear", fakeAsync(() => {
        const emit = jest.spyOn(component.text, "emit");
        const input = fixture.nativeElement.querySelector(
            "input",
        ) as HTMLInputElement;
        tick(700);
        expect(emit).not.toHaveBeenCalled();
        for (const text of ["mi", "micro", ""]) {
            input.value = text;
            input.dispatchEvent(new Event("input"));
            tick(text === "mi" ? 100 : 700);
        }
        expect(emit.mock.calls).toEqual([["micro"], [""]]);
    }));

    it("should create", () => {
        expect(component).toBeTruthy();
    });
});
