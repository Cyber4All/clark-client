import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { LearningObject } from "@entity";
import { NEVER } from "rxjs";
import { finalize } from "rxjs/operators";
import { ToastrOvenService } from "../../../../../../shared/modules/toaster/notification.service";
import { HierarchyEditService } from "../../hierarchy-edit.service";
import { HierarchyNode } from "../../hierarchy-tree.types";
import { ChildLengthComponent } from "./child-length.component";

@Component({
    standalone: true,
    imports: [ChildLengthComponent],
    template: `
        <ng-template #badge let-length>{{ length }}</ng-template>
        <clark-child-length [node]="node" [badge]="badge"></clark-child-length>
    `,
})
class HostComponent {
    node: HierarchyNode = {
        id: "root/child",
        name: "Network Basics",
        length: LearningObject.Length.MODULE,
        editable: true,
        children: [],
    };
}

describe("ChildLengthComponent", () => {
    let fixture: ComponentFixture<HostComponent>;
    let canceled: jest.Mock;
    let button: HTMLButtonElement;
    const edits = { saving: false, lengthChoices: jest.fn() };

    beforeEach(async () => {
        canceled = jest.fn();
        edits.saving = false;
        edits.lengthChoices
            .mockReset()
            .mockReturnValue(NEVER.pipe(finalize(canceled)));
        await TestBed.configureTestingModule({
            imports: [HostComponent, NoopAnimationsModule],
            providers: [
                { provide: HierarchyEditService, useValue: edits },
                { provide: ToastrOvenService, useValue: {} },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        button = fixture.nativeElement.querySelector(".length-trigger");
    });

    it("renders the supplied badge and identifies the child for screen readers", () => {
        expect(button.textContent.trim()).toBe("module");
        expect(button.getAttribute("aria-label")).toBe(
            "Change length of Network Basics, currently Module",
        );
    });

    it("disables the badge while another hierarchy edit is saving", () => {
        edits.saving = true;
        fixture.detectChanges();
        expect(button.disabled).toBe(true);
        button.click();
        expect(edits.lengthChoices).not.toHaveBeenCalled();
    });

    it("cancels the pending check on Escape and allows a fresh request", () => {
        button.click();
        expect(canceled).not.toHaveBeenCalled();
        button.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        expect(canceled).toHaveBeenCalledTimes(1);
        button.click();
        expect(edits.lengthChoices).toHaveBeenCalledTimes(2);
        fixture.destroy();
        expect(canceled).toHaveBeenCalledTimes(2);
    });
});
