import { NgFor, NgIf } from "@angular/common";
import {
    ChangeDetectorRef,
    Component,
    HostListener,
    OnDestroy,
    OnInit,
} from "@angular/core";
import { LearningObject, User } from "@entity";
import { LearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { Observable, Subject, forkJoin, from, merge, of } from "rxjs";
import {
    catchError,
    distinctUntilChanged,
    map,
    switchMap,
    takeUntil,
    tap,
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
    private readonly refreshLengths$ = new Subject<string>();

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
            tap(() => {
                this.pendingLength = undefined;
            }),
        );
        merge(objectId$, this.refreshLengths$)
            .pipe(
                switchMap((id) => {
                    if (!id) {
                        return of({ children: [], parents: [] });
                    }
                    this.lengthStatus = "loading";
                    this.lengthGuidance = "";
                    // The menu may still be open when switching objects.
                    this.lengthOptions = LENGTH_OPTIONS.map((option) => ({
                        ...option,
                        disabled: true,
                    }));
                    return forkJoin([
                        this.store.getChildren(),
                        this.learningObjectService.getLearningObjectParents(id),
                    ]).pipe(
                        map(([children, parents]) => ({ children, parents })),
                        catchError(() => of(null)),
                    );
                }),
                takeUntil(this.destroyed$),
            )
            .subscribe((links) => {
                if (
                    !links?.children ||
                    !links.parents ||
                    [...links.children, ...links.parents].some(
                        (object) => lengthRank(object.length) < 0,
                    )
                ) {
                    this.lengthStatus = "error";
                    return;
                }
                const { children, parents } = links;
                this.lengthOptions = this.getLengthOptions(children, parents);
                this.lengthGuidance = this.getLengthGuidance(children, parents);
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

    // Another Builder tab may have changed a parent or its links.
    @HostListener("window:focus")
    refreshLengths(): void {
        if (this.learningObject?.id) {
            this.refreshLengths$.next(this.learningObject.id);
        }
    }

    // Disable each length that would break a hierarchy link and list every
    // parent or child that blocks that choice in its tooltip.
    private getLengthOptions(
        children: LearningObject[],
        parents: LearningObject[],
    ): DropdownFilterOption[] {
        return LENGTH_OPTIONS.map((option) => {
            const blockedByChildren = children.filter(
                (child) => !isValidChildLength(option.value, child.length),
            );
            const blockedByParents = parents.filter(
                (parent) => !isValidChildLength(parent.length, option.value),
            );
            const reasons: string[] = [];
            if (blockedByChildren.length) {
                reasons.push(
                    COPY.LENGTH_TOOLTIP(this.objectLabels(blockedByChildren)),
                );
            }
            if (blockedByParents.length) {
                reasons.push(
                    COPY.PARENT_LENGTH_TOOLTIP(
                        this.objectLabels(blockedByParents),
                    ),
                );
            }
            return {
                ...option,
                disabled: reasons.length > 0,
                disabledTooltip: reasons.join(" ") || undefined,
            };
        });
    }

    // Summarize the limits set by the longest children and shortest parents,
    // including all objects tied at either limit.
    private getLengthGuidance(
        children: LearningObject[],
        parents: LearningObject[],
    ): string {
        const messages: string[] = [];
        if (children.length) {
            const longest = Math.max(
                ...children.map((child) => lengthRank(child.length)),
            );
            const limiting = children.filter(
                (child) => lengthRank(child.length) === longest,
            );
            messages.push(
                COPY.LENGTH_RESTRICTION(
                    this.objectLabels(limiting),
                    this.formatLevelLabel(limiting[0].length),
                    limiting.length > 1,
                ),
            );
        }
        if (parents.length) {
            const shortest = Math.min(
                ...parents.map((parent) => lengthRank(parent.length)),
            );
            const limiting = parents.filter(
                (parent) => lengthRank(parent.length) === shortest,
            );
            messages.push(
                COPY.PARENT_LENGTH_RESTRICTION(
                    this.objectLabels(limiting),
                    limiting.length > 1,
                ),
            );
        }
        return messages.join(" ");
    }

    private objectLabels(objects: LearningObject[]): string {
        return objects
            .map(
                (object) =>
                    `${object.name} (${this.formatLevelLabel(object.length)})`,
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
