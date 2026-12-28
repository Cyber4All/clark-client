import { NgFor, NgIf } from "@angular/common";
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { LearningObject, User } from "@entity";
import { LearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { Observable, Subject, from, merge, of } from "rxjs";
import {
    catchError,
    distinctUntilChanged,
    map,
    switchMap,
    takeUntil,
} from "rxjs/operators";
import {
    DropdownFilterComponent,
    DropdownFilterOption,
    DropdownFilterSelection,
} from "../../../../shared/components/dropdown-filter/dropdown-filter.component";
import { PillComponent } from "../../../../shared/components/pill/pill.component";
import { SkipLinkComponent } from "../../../../shared/components/skip-link/skip-link.component";
import { TipDirective } from "../../../../shared/directives/tip.directive";
import {
    BuilderStore,
    BUILDER_ACTIONS as actions,
} from "../../builder-store.service";
import { ColumnWrapperComponent } from "../../components/column-wrapper/column-wrapper.component";
import { ContributorPillComponent } from "../../components/contributor-pill/contributor-pill.component";
import { LearningObjectDescriptionComponent } from "../../components/description.component";
import {
    isValidChildLength,
    lengthRank,
} from "../../components/hierarchy-tree/hierarchy-length.util";
import { ScaffoldComponent } from "../../components/scaffold/scaffold.component";
import { UserDropdownComponent } from "../../components/user-dropdown/user-dropdown.component";
import { LearningObjectValidator } from "../../validators/learning-object.validator";
import { COPY } from "./info-page.copy";
import { MetadataComponent } from "./metadata/metadata.component";

const LENGTH_OPTIONS = [
    { label: COPY.NANO, value: LearningObject.Length.NANOMODULE },
    { label: COPY.MICRO, value: LearningObject.Length.MICROMODULE },
    { label: COPY.MOD, value: LearningObject.Length.MODULE },
    { label: COPY.UNIT, value: LearningObject.Length.UNIT },
    { label: COPY.COURSE, value: LearningObject.Length.COURSE },
];

@Component({
    selector: "clark-info-page",
    templateUrl: "./info-page.component.html",
    styleUrls: ["./info-page.component.scss"],
    standalone: true,
    imports: [
        ColumnWrapperComponent,
        NgIf,
        ScaffoldComponent,
        MetadataComponent,
        UserDropdownComponent,
        NgFor,
        ContributorPillComponent,
        LearningObjectDescriptionComponent,
        SkipLinkComponent,
        TipDirective,
        DropdownFilterComponent,
        PillComponent,
    ],
})
export class InfoPageComponent implements OnInit, OnDestroy {
    copy = COPY;
    learningObject: LearningObject;

    selectedLevels: string[] = [];
    selectedLength: string;
    academicLevels = Object.values(LearningObject.Level);
    lengthOptions: DropdownFilterOption[] = LENGTH_OPTIONS;
    lengthStatus: "loading" | "error" | "ready" = "loading";
    lengthGuidance = "";
    private readonly retryChildren$ = new Subject<string>();

    descriptionTouched: boolean;
    descriptionDirty: boolean;
    nameTouched: boolean;
    generatingName = false;
    generatingDescription = false;

    destroyed$: Subject<void> = new Subject();

    // Emits raw name values from the input for per-keystroke checks
    private nameChanges$: Subject<string> = new Subject();
    private pendingLength: string;

    constructor(
        private store: BuilderStore,
        public validator: LearningObjectValidator,
        public cd: ChangeDetectorRef,
        private learningObjectService: LearningObjectService,
    ) {}

    ngOnInit() {
        this.store.agenticGenerationState$
            .pipe(takeUntil(this.destroyed$))
            .subscribe((state) => {
                this.generatingName = state.name;
                this.generatingDescription = state.description;
                this.cd.markForCheck();
            });

        // Compare primitive IDs because the store can mutate an object in place.
        const objectId$ = this.store.learningObjectEvent.pipe(
            map((object) => object?.id),
            distinctUntilChanged(),
        );
        merge(objectId$, this.retryChildren$)
            .pipe(
                switchMap((id) => {
                    this.pendingLength = undefined;
                    if (!id) {
                        return of<LearningObject[]>([]);
                    }
                    this.lengthStatus = "loading";
                    this.lengthGuidance = "";
                    // The menu may still be open when switching objects.
                    this.lengthOptions = LENGTH_OPTIONS.map((option) => ({
                        ...option,
                        disabled: true,
                    }));
                    return from(this.store.getChildren()).pipe(
                        catchError(() => of(null)),
                    );
                }),
                takeUntil(this.destroyed$),
            )
            .subscribe((children) => {
                if (
                    !children ||
                    children.some((child) => lengthRank(child.length) < 0)
                ) {
                    this.lengthStatus = "error";
                    return;
                }
                this.lengthOptions = LENGTH_OPTIONS.map((option) => {
                    const blockers = children.filter(
                        (child) =>
                            !isValidChildLength(option.value, child.length),
                    );
                    return {
                        ...option,
                        disabled: blockers.length > 0,
                        disabledTooltip: blockers.length
                            ? COPY.LENGTH_TOOLTIP(this.childLabels(blockers))
                            : undefined,
                    };
                });
                this.lengthGuidance = this.getLengthGuidance(children);
                this.lengthStatus = "ready";
            });

        this.store.learningObjectEvent
            .pipe(takeUntil(this.destroyed$))
            .subscribe((payload: LearningObject) => {
                if (payload) {
                    // re-initialize our state variables
                    this.learningObject = payload;
                    this.selectedLevels = payload.levels || [];
                    if (
                        !this.pendingLength ||
                        payload.length === this.pendingLength
                    ) {
                        this.selectedLength = payload.length;
                        this.pendingLength = undefined;
                    }
                }
            });

        this.nameChanges$
            .pipe(
                // Makes it so that it doesn't check a name unless it has changed
                distinctUntilChanged(),
                switchMap((name) => this.checkNameAvailability(name)),
                takeUntil(this.destroyed$),
            )
            .subscribe();
    }

    mutateLearningObject(data: any) {
        if (data.description !== this.learningObject.description) {
            this.descriptionDirty = true;
        } else {
            this.descriptionDirty = false;
        }
        this.store.execute(actions.MUTATE_OBJECT, data);
    }

    onNameInput(value: string) {
        this.nameTouched = true;
        this.mutateLearningObject({ name: value });
        this.nameChanges$.next(value);
    }

    getNameError(): string | undefined {
        if (
            !this.nameTouched &&
            !this.validator.showSaveErrors &&
            !this.validator.submissionMode
        ) {
            return undefined;
        }

        return this.validator.get("name");
    }

    retryChildren(): void {
        this.retryChildren$.next(this.learningObject.id);
    }

    private getLengthGuidance(children: LearningObject[]): string {
        if (!children.length) {
            return "";
        }
        const longest = Math.max(
            ...children.map((child) => lengthRank(child.length)),
        );
        const limiting = children.filter(
            (child) => lengthRank(child.length) === longest,
        );
        const length = this.formatLevelLabel(limiting[0].length);
        return COPY.LENGTH_RESTRICTION(
            this.childLabels(limiting),
            length,
            limiting.length > 1,
        );
    }

    private childLabels(children: LearningObject[]): string {
        return children
            .map(
                (child) =>
                    `${child.name} (${this.formatLevelLabel(child.length)})`,
            )
            .join(", ");
    }

    updateLength(selection: DropdownFilterSelection): void {
        const [length] = selection.selectedValues;
        if (
            this.lengthStatus === "ready" &&
            this.lengthOptions.some(
                (option) => option.value === length && !option.disabled,
            )
        ) {
            this.selectedLength = length;
            this.pendingLength = length;
            this.mutateLearningObject({ length });
        }
    }

    formatLevelLabel(level: string): string {
        return level.replace(/\b\w/g, (letter) => letter.toUpperCase());
    }

    private checkNameAvailability(name: string): Observable<void> {
        const trimmedName = (name || "").trim();
        const duplicateErrorText =
            "A learning object with this name already exists! The title should be unique within your learning objects.";

        // If the name is empty, skip the check and return early
        if (!trimmedName) {
            return of(void 0);
        }

        return from(
            this.learningObjectService.checkNameAvailability(
                trimmedName,
                this.learningObject?.id,
            ),
        ).pipe(
            map((available) => {
                if (!available) {
                    this.validator.errors.saveErrors.set(
                        "name",
                        duplicateErrorText,
                    );
                } else {
                    this.validator.errors.saveErrors.delete("name");
                }

                this.cd.markForCheck();
            }),
            catchError(() => of(void 0)),
        );
    }

    toggleContributor(user: User) {
        let action: number;

        // check to see if this user is already a contributor and either add or remove them
        if (
            this.learningObject.contributors
                .map((x) => x.username)
                .includes(user.username)
        ) {
            action = actions.REMOVE_CONTRIBUTOR;
        } else {
            action = actions.ADD_CONTRIBUTOR;
        }

        this.store.execute(action, { user });
    }

    toggleLevel(level: string) {
        const index = this.selectedLevels.indexOf(level);

        if (index >= 0) {
            this.selectedLevels.splice(index, 1);
        } else {
            this.selectedLevels.push(level);
        }

        this.mutateLearningObject({ levels: this.selectedLevels });
    }

    getContributorAttribution() {
        let attribution = "";
        if (
            this.learningObject.contributors &&
            this.learningObject.contributors.length >= 3
        ) {
            // 3 or more contributors: 'a, b, and c'
            for (let i = 0; i < this.learningObject.contributors.length; i++) {
                const name = this.capitalizeName(
                    this.learningObject.contributors[i].name,
                );

                attribution +=
                    i === this.learningObject.contributors.length - 1
                        ? "and " + name
                        : name + ", ";
            }
        } else if (
            this.learningObject.contributors &&
            this.learningObject.contributors.length > 0
        ) {
            // 1 or 2 contributors: 'a' or 'a and b'
            attribution = this.capitalizeName(
                this.learningObject.contributors[0].name,
            );
            if (this.learningObject.contributors.length === 2) {
                attribution +=
                    " and " +
                    this.capitalizeName(
                        this.learningObject.contributors[1].name,
                    );
            }
        } else {
            // No contributors added
            attribution = "List of Contributors";
        }
        return attribution;
    }

    getCollectionAttribution(): string {
        return this.learningObject.collection || "Collection Name";
    }

    private capitalizeName(name) {
        return name.replace(/\b(\w)/g, (s) => s.toUpperCase());
    }

    ngOnDestroy() {
        this.destroyed$.next();
        this.destroyed$.unsubscribe();
    }
}
