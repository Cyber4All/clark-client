import {
    Component,
    Input,
    Output,
    EventEmitter,
    ChangeDetectorRef,
} from "@angular/core";
import { LearningObject } from "@entity";
import { NgIf, NgFor } from "@angular/common";
import { RouterLink } from "@angular/router";
import { ActivateDirective } from "../../../../shared/directives/activate.directive";
import { ContextMenuComponent } from "../../../../shared/modules/contextmenu/context-menu/context-menu.component";
import { CheckBoxComponent } from "../../../../shared/components/checkbox/checkbox.component";
import { DashboardItemComponent } from "../dashboard-item/dashboard-item.component";
import { PopupComponent } from "../../../../shared/modules/popups/popup.component";

@Component({
    selector: "clark-dashboard-list",
    templateUrl: "./list.component.html",
    styleUrls: ["./list.component.scss"],
    standalone: true,
    imports: [
        NgIf,
        RouterLink,
        ActivateDirective,
        ContextMenuComponent,
        CheckBoxComponent,
        NgFor,
        DashboardItemComponent,
        PopupComponent,
    ],
})
export class ListComponent {
    @Input() showOptions: boolean;
    @Input() learningObjects: LearningObject[] = [];
    @Input() title: string;

    trackById(_index: number, object: LearningObject): string {
        return object.id;
    }

    // Event emitters to relay actions to dashboard
    @Output() applyFilters: EventEmitter<any> = new EventEmitter();
    @Output() cancelCollectionSubmission: EventEmitter<LearningObject> =
        new EventEmitter();
    @Output() openChangelog: EventEmitter<any> = new EventEmitter();
    @Output() submitToCollection: EventEmitter<LearningObject> =
        new EventEmitter();
    @Output() submitHierarchy: EventEmitter<LearningObject> =
        new EventEmitter();
    @Output() delete: EventEmitter<any> = new EventEmitter();

    // delete variables
    deleteConfirmation: boolean;
    deleteObjects: LearningObject[];

    // Filtering variables
    filters: Map<string, boolean> = new Map();
    filterMenuDown: boolean;

    // Selection variables
    selected: Map<string, LearningObject> = new Map();
    allSelected = false;

    constructor(private cd: ChangeDetectorRef) {}

    toggleFilterMenu(value) {
        this.filterMenuDown = value;
    }

    /**
     * Add or remove filter from filters list
     *
     * @param filter {string} the filter to be toggled
     */
    toggleFilter(filter: string) {
        if (this.filters.get(filter)) {
            this.filters.delete(filter);
        } else {
            this.filters.set(filter, true);
        }
        this.applyFilters.emit(this.filters);
    }

    /**
     * Clears all filters from the selected filters list
     */
    clearFilters() {
        this.filters.clear();
        this.applyFilters.emit(this.filters);
    }

    /**
     * Returns a boolean indicating whether or not all Learning Object checkboxes are selected
     *
     * @readonly
     * @type {boolean}
     */
    get areAllSelected(): boolean {
        return (
            this.allSelected &&
            this.selected.size === this.learningObjects.length
        );
    }

    /**
     * Selects all learning objects
     */
    selectAll() {
        this.allSelected = !this.allSelected;
        if (this.allSelected) {
            this.selected = new Map(
                // @ts-ignore
                this.learningObjects.map((learningObject) => [
                    learningObject.id,
                    learningObject,
                ]),
            );
            this.cd.detectChanges();
        } else {
            this.selected = new Map();
        }
    }

    /**
     * Decides based on the value whether to select or deselect the learning object
     *
     * @param l learning object to be selected
     * @param value boolean, true if object is selected, false otherwise
     */
    toggleSelect(l: LearningObject, value: boolean) {
        if (value === true) {
            this.selectLearningObject(l);
        } else {
            this.deselectLearningObject(l);
        }
    }

    /**
     * Fired on select of a Learning Object, takes the object and either adds to the list of selected Learning Objects
     *
     * @param l Learning Object to be selected
     */
    selectLearningObject(l: LearningObject) {
        this.selected.set(l.id, l);
        this.cd.detectChanges();

        if (
            this.selected.size === this.learningObjects.length &&
            !this.allSelected
        ) {
            this.allSelected = true;
        }
    }

    /**
     * Fired on select of a Learning Object, takes the object and removes it from the list of selected Learning Objects
     *
     * @param l Learning Object to be deselected
     */
    deselectLearningObject(l: LearningObject) {
        this.selected.delete(l.id);
        this.cd.detectChanges();

        if (
            this.selected.size < this.learningObjects.length &&
            this.allSelected
        ) {
            this.allSelected = false;
        }
    }

    /**
     * Creates a map of the objects that will be deleted. Takes either a single object or
     * sets the objects to be deleted to the objects selected in the checkboxes
     *
     * @param object
     */
    confirmDelete(object?: any) {
        this.deleteObjects = [];
        if (object) {
            this.deleteObjects.push(object);
        } else {
            this.deleteObjects = Array.from(this.selected.values());
        }
        this.deleteConfirmation = true;
    }
}
