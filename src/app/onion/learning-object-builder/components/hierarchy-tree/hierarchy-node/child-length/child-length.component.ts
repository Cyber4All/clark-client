import { Subscription } from "rxjs";
import { NgTemplateOutlet, TitleCasePipe } from "@angular/common";
import {
    ChangeDetectorRef,
    Component,
    EventEmitter,
    inject,
    Input,
    OnDestroy,
    Output,
    TemplateRef,
    ViewChild,
} from "@angular/core";
import { ToastrOvenService } from "../../../../../../shared/modules/toaster/notification.service";
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { LearningObject } from "@entity";
import { HierarchyEditService } from "../../hierarchy-edit.service";
import { HierarchyNode } from "../../hierarchy-tree.types";

/**
 * Lets an author change a child learning object's length from its badge
 * in the Builder hierarchy.
 *
 * When the author activates the badge, {@link HierarchyEditService} checks
 * the object's parents and direct children, including parents outside the
 * visible tree. The menu opens only when at least one alternative is valid.
 * The hierarchy tree revalidates and saves the author's selection.
 */
@Component({
    standalone: true,
    selector: "clark-child-length",
    imports: [
        MatMenu,
        MatMenuItem,
        MatMenuTrigger,
        NgTemplateOutlet,
        TitleCasePipe,
    ],
    templateUrl: "./child-length.component.html",
    styleUrls: ["./child-length.component.scss"],
})
export class ChildLengthComponent implements OnDestroy {
    /** The editable child occurrence represented by this hierarchy row. */
    @Input() node: HierarchyNode;

    /** Renders the current length and each menu option using the length as $implicit. */
    @Input({ required: true }) badge: TemplateRef<{
        $implicit: LearningObject.Length;
    }>;

    /** Emits the requested length before the hierarchy tree saves it. */
    @Output() selected = new EventEmitter<LearningObject.Length>();
    readonly edits = inject(HierarchyEditService);
    @ViewChild(MatMenuTrigger) private trigger: MatMenuTrigger;
    private readonly cd = inject(ChangeDetectorRef);
    private readonly notifications = inject(ToastrOvenService);
    private check?: Subscription;
    choices: LearningObject.Length[] = [];

    loadChoices(): void {
        if (this.edits.saving || (this.check && !this.check.closed)) {
            return;
        }
        const node = this.node;
        this.trigger.focus();
        this.check = this.edits.lengthChoices(node).subscribe({
            next: (choices) => {
                if (this.node !== node || this.edits.saving) {
                    return;
                }
                if (!choices.length) {
                    this.notifications.warning(
                        "Length unchanged",
                        "No other length fits this hierarchy.",
                    );
                    return;
                }
                this.choices = choices;
                // Bind the trigger and render its items before Material moves focus.
                this.cd.detectChanges();
                this.trigger.openMenu();
            },
            error: () =>
                this.notifications.error(
                    "Couldn’t check lengths",
                    "Click the length badge to try again.",
                ),
        });
    }

    cancelCheck(): void {
        this.check?.unsubscribe();
    }

    ngOnDestroy(): void {
        this.cancelCheck();
    }
}
