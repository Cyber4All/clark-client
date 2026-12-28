import {
    ComponentFixture,
    fakeAsync,
    TestBed,
    tick,
} from "@angular/core/testing";
import { ToastrOvenService } from "../notification.service";
import { ToastrOvenComponent } from "./notification.component";

describe("Toast dismissal", () => {
    let fixture: ComponentFixture<ToastrOvenComponent>;
    let service: ToastrOvenService;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ToastrOvenComponent] });
        service = TestBed.inject(ToastrOvenService);
        fixture = TestBed.createComponent(ToastrOvenComponent);
    });

    function advance(ms: number): void {
        fixture.detectChanges();
        tick(ms);
        fixture.detectChanges();
    }

    function buttons(): HTMLButtonElement[] {
        return Array.from(
            fixture.nativeElement.querySelectorAll("button.popup-close"),
        );
    }

    for (const type of [
        "success",
        "error",
        "persistentError",
        "alert",
        "default",
        "warning",
    ] as const) {
        it(`lets users dismiss notifications of type ${type}`, fakeAsync(() => {
            service[type]("Title", "Message");
            advance(250);
            const [button] = buttons();
            expect(button.type).toBe("button");
            expect(button.getAttribute("aria-label")).toBe(
                "Dismiss notification",
            );
            expect(button.querySelector(".fa-times")).toBeTruthy();
            button.click();
            advance(200);
            expect(buttons()).toHaveLength(0);
            advance(5000);
            expect(buttons()).toHaveLength(0);
        }));
    }

    it("keeps persistent errors open after timed neighbors expire", fakeAsync(() => {
        service.persistentError("Persistent", "Message");
        advance(250);
        service.warning("Timed", "Message", 500);
        advance(250);
        expect(buttons().filter((b) => !b.disabled)).toHaveLength(2);
        advance(5000);
        const [persistent, timed] = buttons();
        expect(timed.disabled).toBe(true);
        expect(persistent.disabled).toBe(false);
        persistent.click();
        advance(200);
        expect(buttons()).toHaveLength(0);
    }));

    it("does not close a stacked notification twice when its timer expires", fakeAsync(() => {
        service.persistentError("Persistent", "Message");
        advance(250);
        service.success("Timed", "Message");
        advance(250);
        const [persistent, timed] = buttons();
        timed.click();
        timed.click();
        advance(5000);
        expect(persistent.isConnected).toBe(true);
        expect(persistent.disabled).toBe(false);
        persistent.click();
        advance(200);
        expect(buttons()).toHaveLength(0);
    }));
});
