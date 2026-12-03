import { Injectable } from "@angular/core";
import { LearningObject, LearningOutcome, User, Guideline } from "@entity";
import { AuthService } from "app/core/auth-module/auth.service";
import { Subject, BehaviorSubject } from "rxjs";
import { debounceTime, filter, take, takeUntil } from "rxjs/operators";
import { taxonomy } from "@cyber4all/clark-taxonomy";
import { LearningObjectService as NewLearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { LearningObjectService as RefactoredLearningObjectService } from "app/core/learning-object-module/learning-object/learning-object.service";
import { LearningObjectValidator } from "./validators/learning-object.validator";
import { HttpErrorResponse } from "@angular/common/http";
import { FileUploadMeta } from "./components/content-upload/app/services/typings";
import { Title } from "@angular/platform-browser";
import { UriRetrieverService } from "app/core/learning-object-module/uri-retriever.service";
import { v4 as uuidv4 } from "uuid";
import { DirectoryNode } from "app/shared/modules/filesystem/DirectoryNode";
import { SubmissionsService } from "app/core/learning-object-module/submissions/submissions.service";
import { OutcomeService } from "app/core/learning-object-module/outcomes/outcome.service";
import { FileService } from "app/core/learning-object-module/file/file.service";
import { EditorialService } from "app/core/learning-object-module/editorial.service";
import type {
    AgenticBuilderSuggestions,
    AgenticOutcomeSuggestion,
} from "app/core/learning-object-module/learning-object/learning-object.types";
import { ToastrOvenService } from "app/shared/modules/toaster/notification.service";

/**
 * Defines a list of actions the builder can take
 *
 * @export
 * @enum {number}
 */
export enum BUILDER_ACTIONS {
    CREATE_OUTCOME,
    DELETE_OUTCOME,
    MUTATE_OUTCOME,
    MAP_STANDARD_OUTCOME,
    UNMAP_STANDARD_OUTCOME,
    MUTATE_OBJECT,
    ADD_MATERIALS,
    ADD_FILE_META,
    DELETE_MATERIALS,
    ADD_CONTRIBUTOR,
    REMOVE_CONTRIBUTOR,
    ADD_URL,
    UPDATE_URL,
    REMOVE_URL,
    UPDATE_MATERIAL_NOTES,
    UPDATE_FILE_DESCRIPTION,
    UPDATE_FOLDER_DESCRIPTION,
    DELETE_FILES,
    CHANGE_STATUS,
    TOGGLE_BUNDLE,
    TOGGLE_CONTEXT,
}

export enum BUILDER_ERRORS {
    CREATE_OBJECT,
    DUPLICATE_OBJECT_NAME,
    SPECIAL_CHARACTER_NAME,
    CREATE_OUTCOME,
    INCOMPLETE_OUTCOME,
    FETCH_OBJECT,
    FETCH_OBJECT_MATERIALS,
    UPDATE_FILE_DESCRIPTION,
    UPDATE_OBJECT,
    UPDATE_OUTCOME,
    SUBMIT_REVIEW,
    CANCEL_SUBMISSION,
    DELETE_OUTCOME,
    ADD_FILE_META,
    SERVICE_FAILURE,
}

export type AgenticBuilderField = "name" | "description" | "learningOutcomes";

export interface AgenticBuilderGenerationState {
    name: boolean;
    description: boolean;
    learningOutcomes: boolean;
}

/**
 * A central storage repository for communication between learning object builder components.
 * Maintains a stateful, single-source store for all possible actions as well as handlers for accepting those actions.
 *
 * @export
 * @class BuilderStore
 */
@Injectable({
    providedIn: "root",
})
export class BuilderStore {
    private _learningObject: LearningObject;
    private _outcomesMap: Map<string, Partial<LearningOutcome>> = new Map();

    // keep track of outcomes that exist locally haven't been saved to service yet
    private newOutcomes: Map<string, any> = new Map();

    // Prevent repeated debounced saves from creating the same new outcome twice.
    private creatingOutcomes: Map<string, Promise<void>> = new Map();

    // manages a cache of object data that needs to be saved (debounced)
    private objectCache$: BehaviorSubject<any> = new BehaviorSubject(undefined);

    // manages a cache of outcome data that needs to be saved (debounced)
    private outcomeCache$: BehaviorSubject<any> = new BehaviorSubject(
        undefined,
    );

    // fired when this service is destroyed
    private destroyed$: Subject<void> = new Subject();

    // false until a save operation is attempted, true after that
    public touched: boolean;

    // false until a save operation is successful, true after that
    public savedCorrectly = false;

    /**
     * Public variable used in the file upload process to fire the bundling
     * process correctly and prevent users from exiting the builder prematurely
     *
     * 'upload' is a string to toggle between 4 values:
     *
     * 1. 'true': default value to indicate all files have been uploaded
     * 2. 'false': value indicating that files are being uploaded
     * 3. 'undefined': intermediary value toggled -- see NOTE below
     * 4. 'secondClickBack': used in conjunction with 'undefined' -- see NOTE
     *
     * NOTE: This mainly applies to large files being uploaded. Most web browsers
     * have their own file upload security procedures that check users uploads in
     * their own way. This results in a dialog making the user confirm their upload.
     * 'undefined' is toggled when the file input dialog is fired. The case in chrome
     * is that the dialog will close and the user can navigate freely for serveral
     * seconds on large file uploads before the confirm dialog fires. The undefined value
     * toggles to the 'secondClickBack' after a user attempts to leave the builder in
     * this time frame for the window dialog to appear. 'upload' is then toggled back
     * to 'true' so we don't perpetually keep a user on the builder. At this stage,
     * the upload may have most likly failed based on if the user refreshes, leaves, etc...
     * Otherwise, the file upload process will continue after the user confirms the dialog
     * and the upload value will flip back to 'false' until the upload is complete and then
     * 'true'.
     */
    public upload: "true" | "false" | "undefined" | "secondClickBack" = "true";

    // true if builder is creating/editing a revision, false otherwise
    private _isRevision: boolean;

    // fired when this service needs to propagate changes to the learning object down to children components
    public learningObjectEvent: BehaviorSubject<LearningObject> =
        new BehaviorSubject(undefined);

    // File IDs whose processing status must be checked again after a bundle change.
    public materialProcessingChanged$ = new Subject<string[]>();

    // fired when this service needs to propagate changes to the learning object down to children components
    public outcomeEvent: BehaviorSubject<
        Map<string, Partial<LearningOutcome>>
    > = new BehaviorSubject(undefined);

    // true when there is a save operation in progress or while there are changes that are cached but not yet saved
    public serviceInteraction$: BehaviorSubject<boolean | null> =
        new BehaviorSubject<boolean | null>(false);

    public serviceError$: Subject<BUILDER_ERRORS> = new Subject();

    private agenticGenerationState: BehaviorSubject<AgenticBuilderGenerationState> =
        new BehaviorSubject<AgenticBuilderGenerationState>({
            name: false,
            description: false,
            learningOutcomes: false,
        });
    public agenticGenerationState$ = this.agenticGenerationState.asObservable();

    constructor(
        private auth: AuthService,
        // TODO: The last routes that need to be moved over from learningObjectService (the legacy one) is bundling related
        // TODO: This is temporary while working on story this should be updated with the actual name once the other is removed.
        private refactoredLearningObjectService: RefactoredLearningObjectService,
        private newLearningObjectService: NewLearningObjectService,
        private validator: LearningObjectValidator,
        private titleService: Title,
        private uriRetriever: UriRetrieverService,
        private submissionService: SubmissionsService,
        private outcomeService: OutcomeService,
        private editorialService: EditorialService,
        private fileService: FileService,
        private toaster: ToastrOvenService,
    ) {
        // subscribe to our objectCache$ observable and initiate calls to save object after a debounce
        this.objectCache$
            .pipe(debounceTime(650), takeUntil(this.destroyed$))
            .subscribe((cache) => {
                if (cache !== undefined) {
                    // cache is undefined on initial subscription and immediately after a save request has been successfully initiated
                    this.saveObject(cache);
                }
            });

        // subscribe to our outcomeCache$ observable and initiate calls to save outcome after a debounce
        this.outcomeCache$
            .pipe(debounceTime(650), takeUntil(this.destroyed$))
            .subscribe((cache) => {
                if (cache !== undefined) {
                    // cache is undefined on initial subscription and immediately after a save request has been successfully initiated
                    this.saveOutcome(cache);
                }
            });
    }

    /**
     * Retrieve stored learning object
     *
     * @readonly
     * @memberof BuilderStore
     */
    get learningObject() {
        return this._learningObject;
    }

    setAgenticGeneration(fields: AgenticBuilderField[]): void {
        this.agenticGenerationState.next({
            name: fields.includes("name"),
            description: fields.includes("description"),
            learningOutcomes: fields.includes("learningOutcomes"),
        });
    }

    clearAgenticGeneration(): void {
        this.setAgenticGeneration([]);
    }

    /**
     * Retrieve stored outcomes
     *
     * @memberof BuilderStore
     */
    private get outcomes() {
        return this._outcomesMap;
    }

    get currentOutcomes(): Partial<LearningOutcome>[] {
        return Array.from(this._outcomesMap.values());
    }

    async applyAgenticSuggestions(
        suggestions: AgenticBuilderSuggestions,
        acceptedFields: Set<"name" | "description">,
        acceptedOutcomeIndexes: Set<number>,
    ): Promise<void> {
        const objectUpdates: Partial<LearningObject> = {};
        if (acceptedFields.has("name") && suggestions.name !== undefined) {
            objectUpdates.name = suggestions.name;
        }
        if (
            acceptedFields.has("description") &&
            suggestions.description !== undefined
        ) {
            objectUpdates.description = suggestions.description;
        }

        if (Object.keys(objectUpdates).length) {
            await this.applyAgenticObjectUpdates(objectUpdates);
        }

        for (const index of acceptedOutcomeIndexes) {
            const outcome = suggestions.learningOutcomes?.[index];
            if (outcome) {
                await this.applyAgenticOutcome(outcome);
            }
        }
    }

    private async applyAgenticOutcome(
        suggestion: AgenticOutcomeSuggestion,
    ): Promise<void> {
        await this.waitForCurrentServiceInteraction();
        this.serviceInteraction$.next(true);
        const id = await this.execute(BUILDER_ACTIONS.CREATE_OUTCOME);
        const outcome = this.outcomes.get(id) as Partial<LearningOutcome> & {
            serviceId?: string;
        };
        outcome.bloom = suggestion.bloom;
        outcome.verb = suggestion.verb;
        outcome.text = suggestion.text;
        this.outcomes.set(id, outcome);
        this.outcomeEvent.next(this.outcomes);
        this.validator.validateLearningObject(
            this.learningObject,
            this.outcomes,
        );

        this.touched = true;
        try {
            await this.trackOutcomeCreation({
                id,
                bloom: outcome.bloom,
                verb: outcome.verb,
                text: outcome.text,
                mappings: outcome.mappings,
            });

            if (!isMongoObjectId(outcome.serviceId)) {
                throw new Error(
                    "The outcome create response did not include a valid database ID.",
                );
            }
        } catch (error) {
            this.outcomes.delete(id);
            this.newOutcomes.delete(id);
            this.outcomeEvent.next(this.outcomes);
            this.validator.validateLearningObject(
                this.learningObject,
                this.outcomes,
            );
            this.handleServiceError(
                error as HttpErrorResponse,
                BUILDER_ERRORS.INCOMPLETE_OUTCOME,
            );
            throw error;
        }
    }

    private async applyAgenticObjectUpdates(
        updates: Partial<LearningObject>,
    ): Promise<void> {
        await this.waitForCurrentServiceInteraction();
        this.serviceInteraction$.next(true);
        const queuedUpdates = this.objectCache$.getValue();
        const payload = Object.assign({}, queuedUpdates || {}, updates);
        this.objectCache$.next(undefined);
        try {
            await this.refactoredLearningObjectService.save(
                this.learningObject.id,
                payload,
            );

            const updatedObject = Object.assign(
                this.learningObject.toPlainObject(),
                payload,
            );
            this.learningObject = new LearningObject(updatedObject);
            this.validator.validateLearningObject(
                this.learningObject,
                this.outcomes,
            );
        } catch (error) {
            this.handleServiceError(
                error as HttpErrorResponse,
                BUILDER_ERRORS.UPDATE_OBJECT,
            );
            throw error;
        } finally {
            this.serviceInteraction$.next(false);
        }
    }

    private async waitForCurrentServiceInteraction(): Promise<void> {
        if (this.serviceInteraction$.getValue() === true) {
            await this.serviceInteraction$
                .pipe(
                    filter((value) => value !== true),
                    take(1),
                )
                .toPromise();
        }
    }

    /**
     * Set stored learning object
     *
     * @param {LearningObject} object the object to set
     * @memberof BuilderStore
     */
    private set learningObject(object: LearningObject) {
        this._learningObject = object;
        this.learningObjectEvent.next(this.learningObject);

        if (![LearningObject.Status.UNRELEASED].includes(object.status)) {
            this.validator.submissionMode = true;
        }
    }

    /**
     * Set stored outcomes
     *
     * @memberof BuilderStore
     */
    private set outcomes(map: Map<string, Partial<LearningOutcome>>) {
        this._outcomesMap = map;
        this.outcomeEvent.next(this.outcomes);
    }

    set isRevision(isRevision: boolean) {
        this._isRevision = isRevision;
    }

    /**
     * Retrieve a learning object from the service by id
     *
     * @param {string} cuid
     * @returns {Promise<LearningObject>}
     * @memberof BuilderStore
     */
    fetch(
        cuid: string,
        version?: any,
        username?: string,
    ): Promise<LearningObject> {
        this.touched = true;

        // don't ask, don't tell
        // but if anything breaks, this might be a culprit
        let revisionId: any = 0;
        // conditionally call either the getLearningObject function or the getLearningObjectRevision function based on function input
        const retrieve =
            this._isRevision && revisionId !== undefined && username
                ? async () => {
                      // eslint-disable-next-line eqeqeq
                      if (revisionId == 0) {
                          revisionId =
                              await this.editorialService.createRevision(cuid);
                      }

                      return this.refactoredLearningObjectService.getLearningObject(
                          cuid,
                          revisionId,
                      );
                  }
                : async () => {
                      const value = this.uriRetriever.getLearningObject(
                          { cuidInfo: { cuid, version } },
                          ["children", "parents", "materials", "outcomes"],
                      );
                      return value.toPromise();
                  };

        return retrieve()
            .then((object) => {
                this.learningObject = object;
                // this learning object is submitted, ensure submission mode is on
                this.validator.submissionMode =
                    this.learningObject.status &&
                    ![LearningObject.Status.UNRELEASED].includes(
                        this.learningObject.status,
                    );
                this.outcomes = this.parseOutcomes(
                    this.learningObject.outcomes,
                );
                this.validator.validateLearningObject(
                    this.learningObject,
                    this.outcomes,
                );
                // set the title of page to the learning object name
                this.titleService.setTitle(
                    "CLARK | " + this.learningObject.displayName,
                );
                this.savedCorrectly = true;
                return this.learningObject;
            })
            .catch((e) => {
                this.handleServiceError(e, BUILDER_ERRORS.FETCH_OBJECT);
                return null;
            });
    }

    /**
     * Retrieves materials for learning object
     *
     * @returns void
     * @memberof BuilderStore
     */
    async fetchMaterials(): Promise<void> {
        try {
            const materials =
                await this.newLearningObjectService.getLearningObjectMaterials(
                    this.learningObject.id,
                );
            this.learningObject.materials = materials;
            this.learningObjectEvent.next(this.learningObject);
        } catch (error) {
            this.handleServiceError(
                error,
                BUILDER_ERRORS.FETCH_OBJECT_MATERIALS,
            );
        }
    }

    /**
     * Retrieves the Learning Objects children
     *
     */
    async getChildren(): Promise<LearningObject[]> {
        if (!this.learningObject.id) {
            return [];
        }

        if (this.learningObject.resourceUris !== undefined) {
            const children = this.uriRetriever.getLearningObjectChildren({
                uri: this.learningObject.resourceUris.children,
            });
            return children.toPromise();
        } else {
            await this.fetch(
                this.learningObject.cuid,
                this.learningObject.version,
            );
            return this.getChildren();
        }
    }

    /**
     * Sets the learning objects children after they have been re-ordered
     *
     * @param remove {boolean} True if removing a child from the list, false if adding
     */
    async setChildren(children: string[], remove: boolean = false) {
        if (!this.learningObject.id) {
            return;
        }

        this.serviceInteraction$.next(true);
        if (remove) {
            children = this.learningObject.children
                .filter((child) => !children.includes(child.id))
                .map((child) => child.id);
        }
        await this.refactoredLearningObjectService.setChildren(
            this.learningObject.id,
            children,
            remove,
        );
        this.serviceInteraction$.next(false);
    }

    /**
     * Creates and stores a new blank learning object
     *
     * @returns {LearningObject} new blank learning object
     * @memberof BuilderStore
     */
    makeNew(): LearningObject {
        this.titleService.setTitle("CLARK | Untitled Learning Object");
        this.learningObject = new LearningObject({ author: this.auth.user });
        this.outcomes = new Map();
        this.createLearningObject(this.learningObject.toPlainObject());
        return this.learningObject;
    }

    /**
     * Convert an array of Learning Outcomes to a map of LearningOutcomes keyed by id
     *
     * @private
     * @param {LearningOutcome[]} outcomes array of LearningOutcomes to convert
     * @return {Map<string, LearningOutcome}
     * @memberof BuilderStore
     */
    private parseOutcomes(outcomes: LearningOutcome[]) {
        return new Map(
            outcomes.map((outcome): [string, LearningOutcome] => [
                outcome.id,
                outcome,
            ]),
        );
    }

    /**
     * Executes a specific action handler based on the passed action parameter
     *
     * @param {number} action predefined action from the BUILDER_ACTIONS enum
     * @param {*} [data] (optional) data that should be passed to action handler
     * @returns {Promise<any>}
     * @memberof BuilderStore
     */
    async execute(action: BUILDER_ACTIONS, data?: any): Promise<any> {
        switch (action) {
            case BUILDER_ACTIONS.MUTATE_OBJECT:
                return await this.mutateObject(data);
            case BUILDER_ACTIONS.CREATE_OUTCOME:
                return await this.createOutcome();
            case BUILDER_ACTIONS.DELETE_OUTCOME:
                return await this.deleteOutcome(data.id);
            case BUILDER_ACTIONS.MUTATE_OUTCOME:
                return await this.mutateOutcome(data.id, data.params);
            case BUILDER_ACTIONS.MAP_STANDARD_OUTCOME:
                return await this.mapStandardOutcomeMapping(
                    data.id,
                    data.guideline,
                );
            case BUILDER_ACTIONS.UNMAP_STANDARD_OUTCOME:
                return await this.unmapStandardOutcomeMapping(
                    data.id,
                    data.guideline,
                );
            case BUILDER_ACTIONS.ADD_CONTRIBUTOR:
                return await this.addContributor(data.user);
            case BUILDER_ACTIONS.REMOVE_CONTRIBUTOR:
                return await this.removeContributor(data.user);
            case BUILDER_ACTIONS.ADD_FILE_META:
                return await this.addFileMeta(data.files);
            case BUILDER_ACTIONS.ADD_URL:
                return await this.addUrl();
            case BUILDER_ACTIONS.UPDATE_URL:
                return await this.updateUrl(data.index, data.url);
            case BUILDER_ACTIONS.REMOVE_URL:
                return await this.removeUrl(data);
            case BUILDER_ACTIONS.UPDATE_MATERIAL_NOTES:
                return await this.updateNotes(data);
            case BUILDER_ACTIONS.UPDATE_FILE_DESCRIPTION:
                return await this.updateFileDescription(
                    data.id,
                    data.description,
                );
            case BUILDER_ACTIONS.UPDATE_FOLDER_DESCRIPTION:
                return await this.updateFolderDescription({
                    path: data.path,
                    description: data.description,
                });
            case BUILDER_ACTIONS.DELETE_FILES:
                return await this.removeFiles(data.fileIds);
            case BUILDER_ACTIONS.CHANGE_STATUS:
                if (this.savedCorrectly) {
                    return await this.changeStatus(data.status, data.reason);
                } else {
                    return;
                }
            case BUILDER_ACTIONS.TOGGLE_BUNDLE:
                return await this.toggleBundle(data);
            case BUILDER_ACTIONS.TOGGLE_CONTEXT:
                return this.toggleContext(data);
            default:
                console.error("Error! Invalid action taken!");
                return;
        }
    }

    /**
     * Grabs all file IDs of the root folder.
     * Helper function for toggleBundle
     *
     * @param folder the current folder to grab fileIDs
     * @returns all of the subFile IDs of the root folder
     */
    private getAllFolderFileIDs(folder: DirectoryNode) {
        const fileIDs = [];

        // add folder's files to fileIDs list
        folder.getFiles().forEach((file) => {
            fileIDs.push(file._id);
        });

        // recursively check subfolders for files and do the same thing
        folder.getFolders().forEach((subFolder) => {
            fileIDs.push(...this.getAllFolderFileIDs(subFolder));
        });

        // return fileIDs
        return fileIDs;
    }

    /**
     * Calls toggleBundle in LO service to save packageable property
     *
     * @param event - state: the new packageable property
     *              - item: the file/folder to save
     */
    async toggleBundle(event: { state: boolean; item: any }) {
        let fileIDs: string[];
        if (event.item instanceof DirectoryNode) {
            // event.item is a Folder
            fileIDs = this.getAllFolderFileIDs(event.item);
        } else {
            // event.item is a File
            fileIDs = [event.item._id];
        }
        await this.fileService.toggleBundle(
            this.learningObject.id,
            fileIDs,
            event.state,
        );
        this.materialProcessingChanged$.next(fileIDs);
    }

    /**
     * Legacy context persistence retained for model compatibility.
     * TODO: Re-enable a Context control only when the generation backend
     * supports explicit source selection.
     */
    private toggleContext(event: {
        state: boolean;
        item: DirectoryNode | LearningObject.Material.File;
    }): void {
        const files =
            event.item instanceof DirectoryNode
                ? this.getAllFolderFiles(event.item)
                : [event.item];

        files.forEach((file) => {
            file.context = event.state;
        });
        this.learningObjectEvent.next(this.learningObject);
        this.saveObject({
            materials: { files: this.learningObject.materials.files },
        });
    }

    private getAllFolderFiles(
        folder: DirectoryNode,
    ): LearningObject.Material.File[] {
        return [
            ...folder.getFiles(),
            ...folder
                .getFolders()
                .reduce(
                    (files, subFolder) =>
                        files.concat(this.getAllFolderFiles(subFolder)),
                    [] as LearningObject.Material.File[],
                ),
        ];
    }

    /**
     *
     *
     * @memberof BuilderStore
     */
    sendOutcomeCache() {
        const currentCacheValue = this.outcomeCache$.getValue();
        if (currentCacheValue) {
            this.saveOutcome(currentCacheValue);
        }
    }

    ///////////////////////////////
    //  BUILDER ACTION HANDLERS  //
    ///////////////////////////////

    private async changeStatus(status: LearningObject.Status, reason?: string) {
        await this.refactoredLearningObjectService.updateLearningObjectStatus(
            this.learningObject.id,
            status,
            reason,
        );
    }

    private createOutcome() {
        const outcome: Partial<LearningOutcome> = {
            bloom: "",
            verb: "",
            text: "",
            mappings: [],
        };
        outcome.id = uuidv4();

        // this outcome needs to be created in the API, not modified, so store it in newOutcomes map
        this.newOutcomes.set(outcome.id, true);

        this.outcomes.set(outcome.id, outcome);
        this.outcomeEvent.next(this.outcomes);

        // Only validate if the id is a mongo id
        if (outcome.id.length === 24) {
            this.validator.validateLearningOutcome(outcome);
        }

        return outcome.id;
    }

    private deleteOutcome(id: string) {
        // grab the outcome that's about to be deleted
        const outcome: Partial<LearningOutcome> = this.outcomes.get(id);
        // delete the outcome
        this.outcomes.delete(id);
        this.outcomeEvent.next(this.outcomes);

        this.validator.validateLearningObject(
            this.learningObject,
            this.outcomes,
        );

        // we make a service call here instead of referring to the saveObject method since the API has a different route for outcome deletion
        if (
            !checkIfUUID(outcome.serviceId || outcome.id) &&
            (outcome.serviceId || outcome.id)
        ) {
            this.serviceInteraction$.next(true);
            this.outcomeService
                .deleteOutcome(outcome.serviceId || outcome.id)
                .then(() => {
                    this.savedCorrectly = true;
                    this.serviceInteraction$.next(false);
                })
                .catch((e) => {
                    this.handleServiceError(e, BUILDER_ERRORS.DELETE_OUTCOME);
                });
        } else {
            this.savedCorrectly =
                this.validator.saveable &&
                this.validator.submittable &&
                this.validator.outcomeValidator.submittable;
        }
    }

    private mutateOutcome(
        id: string,
        params: {
            verb?: string | undefined;
            bloom?: string | undefined;
            text?: string;
        },
    ) {
        const outcome = this.outcomes.get(id);
        if (params.bloom && params.bloom !== outcome.bloom) {
            outcome.bloom = params.bloom;
            outcome.verb = taxonomy.taxons[params.bloom].verbs[0];
        } else if (params.verb) {
            outcome.verb = params.verb;
        } else if (typeof params.text === "string") {
            outcome.text = params.text;
        }

        this.outcomes.set(outcome.id, outcome);
        this.outcomeEvent.next(this.outcomes);

        // validateLearningObject here over validateLearningOutcome to remove a "must contain one valid outcome" error if it exists
        this.validator.validateLearningObject(
            this.learningObject,
            this.outcomes,
        );

        const error = this.validator.getOutcome(outcome.id);

        if (error) {
            this.savedCorrectly = false;
            this.displayErrorMessage(error);
        } else {
            this.savedCorrectly = true;
        }

        if (outcome.bloom && outcome.verb && outcome.text) {
            this.saveOutcome(
                {
                    id: outcome.id,
                    bloom: outcome.bloom,
                    verb: outcome.verb,
                    text: outcome.text,
                    serviceId: (
                        outcome as Partial<LearningOutcome> & {
                            serviceId?: string;
                        }
                    ).serviceId,
                },
                true,
            );
        }
        return outcome;
    }

    private mapStandardOutcomeMapping(id: string, guideline: Guideline) {
        const outcome = this.outcomes.get(id);
        outcome.mappings.push(guideline);
        this.outcomes.set(outcome.id, outcome);
        this.outcomeEvent.next(this.outcomes);
        this.saveOutcome(
            {
                id:
                    (
                        outcome as Partial<LearningOutcome> & {
                            serviceId?: string;
                        }
                    ).serviceId || outcome.id,
                mappings: outcome.mappings.map((x) => x.guidelineId),
            },
            true,
        );
    }

    private unmapStandardOutcomeMapping(id: string, standardOutcome: any) {
        const outcome = this.outcomes.get(id);
        const mappedOutcomes = outcome.mappings;
        for (let i = 0, l = mappedOutcomes.length; i < l; i++) {
            if (mappedOutcomes[i].guidelineId === standardOutcome.guidelineId) {
                outcome.mappings.splice(i, 1);
                break;
            }
        }

        this.outcomes.set(outcome.id, outcome);
        this.outcomeEvent.next(this.outcomes);

        this.saveOutcome(
            {
                id:
                    (
                        outcome as Partial<LearningOutcome> & {
                            serviceId?: string;
                        }
                    ).serviceId || outcome.id,
                mappings: mappedOutcomes.map((x) => x.guidelineId),
            },
            true,
        );
    }

    // TODO type this parameter
    private mutateObject(data: any) {
        const dataProperties = Object.keys(data);

        const learningObject: Partial<LearningObject> =
            this.learningObject.toPlainObject();

        for (const k of dataProperties) {
            learningObject[k] = data[k];
        }

        this.validator.validateLearningObject(learningObject, this.outcomes);

        const hasInvalidNameChange =
            dataProperties.includes("name") && !!this.validator.get("name");

        if (!hasInvalidNameChange) {
            this.learningObject = new LearningObject(learningObject);
        }

        if (this.validator.saveable) {
            this.saveObject(data, true);
        }
    }

    private addContributor(user: User) {
        this.learningObject.addContributor(user);
        this.validator.validateLearningObject(this.learningObject);
        this.saveObject(
            {
                contributors: this.learningObject.contributors.map(
                    (x) => x.userId,
                ),
            },
            true,
        );
    }

    private removeContributor(user: User) {
        const index = this.learningObject.contributors
            .map((x) => x.username)
            .indexOf(user.username);
        if (index >= 0) {
            this.learningObject.removeContributor(
                this.learningObject.contributors.indexOf(user),
            );
            this.validator.validateLearningObject(this.learningObject);

            const message =
                this.validator.errors.submitErrors.get("contributors");
            if (message) {
                this.validator.errors.saveErrors.set("contributors", message);
            }

            this.saveObject(
                {
                    contributors: this.learningObject.contributors.map(
                        (x) => x.userId,
                    ),
                },
                true,
            );
        } else {
            console.error(
                "Error removing contributor! User not found in contributors array!",
            );
        }
    }
    /**
     * Adds Url to Learning Object's materials
     *
     * @memberof BuilderStore
     */
    private async addFileMeta(files: FileUploadMeta[]): Promise<any> {
        this.serviceInteraction$.next(true);
        try {
            const addedFiles = await this.fileService.addFileMeta({
                // FileService batches by removing items from the input array.
                // Keep the upload event's metadata intact for any other listeners.
                files: [...files],
                objectId: this.learningObject.id,
            });
            this.addFilesToMaterials(addedFiles);
        } catch (e) {
            this.handleServiceError(e, BUILDER_ERRORS.ADD_FILE_META);
        } finally {
            this.serviceInteraction$.next(false);
        }
    }

    private addFilesToMaterials(
        uploadedFiles: LearningObject.Material.File[],
    ): void {
        const existingFiles = this.learningObject.materials?.files ?? [];
        const existingIds = new Set(existingFiles.map((file) => file._id));
        const filesToAdd = uploadedFiles.filter(
            (file) => !existingIds.has(file._id),
        );

        if (filesToAdd.length) {
            this.learningObject.materials.files = [
                ...existingFiles,
                ...filesToAdd,
            ];
            this.learningObjectEvent.next(this.learningObject);
        }
    }

    /**
     * Function to set toggles during file/folder uploads process
     */
    toggleUploadComplete(val: any) {
        this.upload = val;
    }

    /**
     * Adds Url to Learning Object's materials
     *
     * @memberof BuilderStore
     */
    private addUrl(): void {
        this.learningObject.materials.urls.push({ url: "", title: "" });
        this.learningObjectEvent.next(this.learningObject);
    }

    /**
     * Updates Url at given index
     * Also checks for valid Url and title field input against the supplied regex pattern
     *
     * @param {number} index
     * @param {Url} url
     * @memberof BuilderStore
     */
    private updateUrl(index: number, url: LearningObject.Material.Url): void {
        const validUrlExpr =
            /^(?:http(s)?:\/\/)?[\w.-]+(?:\.[\w\.-]+)+[\w\-\._~:/?#[\]@!\$&'\(\)\*\+\%,;=.]+$/;
        if (url.url.match(validUrlExpr) && url.title !== "") {
            this.learningObject.materials.urls[index] = url;
            this.learningObjectEvent.next(this.learningObject);
            this.saveObject({
                materials: { urls: this.learningObject.materials.urls },
            });
        }
    }

    /**
     * Removes Url from Learning Object's materials at given index
     *
     * @param {number} index
     * @memberof BuilderStore
     */
    private removeUrl(index: number): void {
        if (index !== undefined) {
            this.learningObject.materials.urls.splice(index, 1);
        }
        this.learningObjectEvent.next(this.learningObject);
        this.saveObject({
            materials: { urls: this.learningObject.materials.urls },
        });
    }

    /**
     * Updates Learning Object's material notes
     *
     * @param {string} notes
     * @returns {*}
     * @memberof BuilderStore
     */
    private updateNotes(notes: string): void {
        this.learningObject.materials.notes = notes;
        this.learningObjectEvent.next(this.learningObject);
        this.saveObject({ materials: { notes: notes } });
    }

    /**
     * Updates description for file and re-fetches Learning Object
     *
     * @param {*} fileId
     * @param {*} description
     * @returns void
     * @memberof BuilderStore
     */
    private updateFileDescription(fileId: any, description: any): void {
        const index = this.findFile(fileId);
        this.learningObject.materials.files[index].description = description;
        this.fileService
            .updateFileDescription(this.learningObject.id, fileId, description)
            .then((e) => {
                this.learningObjectEvent.next(this.learningObject);
            })
            .catch((e) =>
                this.handleServiceError(
                    e,
                    BUILDER_ERRORS.UPDATE_FILE_DESCRIPTION,
                ),
            );
    }

    /**
     * Updates folder description if index is provided. Else creates adds new folder description
     *
     * @param {string} [path]
     * @param {number} [index]
     * @param {string} description
     * @memberof BuilderStore
     */
    private updateFolderDescription(params: {
        path: string;
        description: string;
    }): void {
        // If the folder path already exists, update the description
        // Otherwise, add a new folder description
        const index =
            this.learningObject.materials.folderDescriptions.findIndex(
                (folder) => folder.path === params.path,
            );
        if (index !== -1) {
            this.learningObject.materials.folderDescriptions[
                index
            ].description = params.description;
        } else {
            this.learningObject.materials.folderDescriptions.push({
                path: params.path,
                description: params.description,
            });
        }

        // Update the learning object
        this.learningObjectEvent.next(this.learningObject);
        this.saveObject({
            materials: {
                folderDescriptions:
                    this.learningObject.materials.folderDescriptions,
            },
        });
    }

    /**
     * Removes files from array of file meta
     *
     * @private
     * @param {string[]} fileIds
     * @memberof BuilderStore
     */
    private removeFiles(fileIds: string[]) {
        fileIds.forEach((fileId) => {
            const index = this.findFile(fileId);
            this.learningObject.materials.files.splice(index, 1);
        });
        this.learningObjectEvent.next(this.learningObject);
    }

    /**
     * Returns index of file
     *
     * @private
     * @param {string} fileId
     * @returns {number}
     * @memberof BuilderStore
     */
    private findFile(fileId: string): number {
        let index = -1;
        for (let i = 0; i < this.learningObject.materials.files.length; i++) {
            const file = this.learningObject.materials.files[i];
            if (file._id === fileId) {
                index = i;
                break;
            }
        }
        return index;
    }

    ///////////////////////////
    //  SERVICE INTERACTION  //
    ///////////////////////////

    /**
     * Checks for submittable object, returns true if it's submittable and false otherwise
     *
     *@param {string} [collection]
     * @memberof BuilderStore
     */
    public canSubmit(): boolean {
        this.validator.validateLearningObject(
            this.learningObject,
            this.outcomes,
        );
        this.validator.submissionMode = true;

        return this.validator.saveable && this.validator.submittable;
    }

    public cancelSubmission(): void {
        this.submissionService
            .unsubmitLearningObject(this.learningObject.id)
            .then(() => {
                this.learningObject.status = LearningObject.Status.UNRELEASED;
                this.validator.submissionMode = false;
                this.learningObjectEvent.next(this.learningObject);
            })
            .catch((e) => {
                this.handleServiceError(e, BUILDER_ERRORS.CANCEL_SUBMISSION);
            });
    }

    /**
     * Public function to remove empty outcomes from a learning object
     */
    public async removeEmptyOutcomes() {
        // The learning object may never have loaded (e.g. the initial fetch failed);
        // there is nothing to clean up in that case
        if (!this.learningObject?.cuid) {
            return;
        }
        // Get most up-to-date values for current learning object
        const refreshed = await this.fetch(
            this.learningObject.cuid,
            this.learningObject.version,
        );
        // fetch reports its own errors and resolves to null on failure
        if (!refreshed?.cuid) {
            return;
        }
        // Retrieve outcomes of current learning object
        const value = await this.uriRetriever
            .getLearningObject({ cuidInfo: { cuid: refreshed.cuid } }, [
                "outcomes",
            ])
            .toPromise();
        if (!value?.outcomes) {
            return;
        }
        // Iterate through outcomes
        value.outcomes.map((outcome) => {
            // If the outcome text is empty, remove outcome
            if (outcome.text === "" || outcome.text === null) {
                this.deleteOutcome(outcome.id);
            }
        });
    }

    /**
     * Handles saving a LearningObject
     *
     * @private
     * @param {*} data
     * @param {boolean} [delay]
     * @returns
     * @memberof BuilderStore
     */
    private saveObject(data: any, delay?: boolean) {
        this.titleService.setTitle(
            "CLARK | " + this.learningObject.displayName,
        );
        let value = this.objectCache$.getValue();
        this.touched = true;
        const canSave =
            this.validator.saveable ||
            (this.validator.submissionMode && this.validator.submittable);

        if (!canSave) {
            this.objectCache$.next(undefined);
            this.serviceInteraction$.next(false);
            return;
        }

        // if delay is true, combine the new properties with the object in the cache exit
        // the cache subject will automatically call this function again without a delay property
        if (delay || this.serviceInteraction$.getValue()) {
            const newValue = value ? Object.assign(value, data) : data;
            this.objectCache$.next(newValue);
        } else {
            // clear the cache before submission so that any late arrivals will be cached for the next query
            this.objectCache$.next(undefined);

            // if value is undefined here, this means we've called this function without a delay and there aren't any cached values
            // in this case we'll use the current data instead
            value = value || data;
            if (!this.learningObject.id) {
                this.createLearningObject(
                    Object.assign(this.learningObject.toPlainObject(), value),
                );
            } else {
                // this is an existing object and we can save it (has a saveable name)
                this.updateLearningObject(value);
            }
        }

        if (this.outcomeCache$.getValue()) {
            this.saveOutcome(this.outcomeCache$.getValue());
        }
    }

    /**
     * Handles service interaction for creating a LearningObject
     *
     * @private
     * @param {Partial<LearningObject>} object
     * @memberof BuilderStore
     */
    private createLearningObject(object: Partial<LearningObject>) {
        this.serviceInteraction$.next(true);
        object.status = LearningObject.Status.UNRELEASED;
        this.refactoredLearningObjectService
            .create(object)
            .then((learningObject) => {
                const postCreateUpdates =
                    this.getPostCreateUpdatePayload(object);
                this.learningObject = this.mergeCreatedLearningObject(
                    learningObject,
                    object,
                );
                this.learningObjectEvent.next(this.learningObject);

                if (Object.keys(postCreateUpdates).length) {
                    this.updateLearningObject(postCreateUpdates);
                } else {
                    this.savedCorrectly = true;
                    this.serviceInteraction$.next(false);
                }
            })
            .catch((e) => {
                this.serviceInteraction$.next(false);
                if (e.status === 400) {
                    const validationError = this.getServiceValidationError(e);
                    this.validator.errors.saveErrors.set(
                        validationError.property,
                        validationError.message,
                    );
                    this.handleServiceError(
                        e,
                        BUILDER_ERRORS.SPECIAL_CHARACTER_NAME,
                    );
                } else {
                    this.handleServiceError(e, BUILDER_ERRORS.CREATE_OBJECT);
                }
            });
    }

    private mergeCreatedLearningObject(
        createdObject: LearningObject,
        localObject: Partial<LearningObject>,
    ): LearningObject {
        const created = createdObject.toPlainObject();
        const local: any = Object.assign({}, localObject);

        delete local.id;
        delete local.cuid;
        delete local.date;
        delete local.resourceUris;
        delete local.revisionUri;
        delete local.revision;
        delete local.version;
        delete local.parents;
        delete local.metrics;
        delete local.assigned;

        return new LearningObject(Object.assign(created, local));
    }

    private getPostCreateUpdatePayload(
        object: Partial<LearningObject>,
    ): Partial<LearningObject> {
        const updates: any = {};

        if (object.name) {
            updates.name = object.name;
        }

        if (object.description) {
            updates.description = object.description;
        }

        if (object.length) {
            updates.length = object.length;
        }

        if (object.levels) {
            updates.levels = object.levels;
        }

        if (object.materials) {
            updates.materials = object.materials;
        }

        if (object.contributors?.length) {
            updates.contributors = object.contributors.map(
                (contributor: any) =>
                    contributor.userId || contributor.id || contributor,
            ) as any;
        }

        return updates;
    }

    /**
     * Handles service interaction for updating a LearningObject
     *
     * @private
     * @param {Partial<LearningObject>} object
     * @memberof BuilderStore
     */
    private updateLearningObject(object: Partial<LearningObject>) {
        this.serviceInteraction$.next(true);
        this.refactoredLearningObjectService
            .save(this.learningObject.id, object)
            .then(() => {
                this.serviceInteraction$.next(false);
                this.savedCorrectly = true;
            })
            .catch((e) => {
                this.savedCorrectly = false;
                if (e.status === 400) {
                    const validationError = this.getServiceValidationError(e);
                    this.validator.errors.saveErrors.set(
                        validationError.property,
                        validationError.message,
                    );
                    this.handleServiceError(
                        e,
                        BUILDER_ERRORS.SPECIAL_CHARACTER_NAME,
                    );
                } else {
                    this.handleServiceError(e, BUILDER_ERRORS.UPDATE_OBJECT);
                }
            });
    }

    private getServiceValidationError(e: HttpErrorResponse): {
        property: string;
        message: string;
    } {
        let body: any = e.error;
        if (typeof e.error === "string") {
            try {
                body = JSON.parse(e.error);
            } catch (_error) {
                body = { message: e.error };
            }
        }

        const serviceMessage = body?.message ?? e.error?.message ?? "";
        const firstMessage = Array.isArray(serviceMessage)
            ? serviceMessage[0]
            : serviceMessage;
        const message = Array.isArray(firstMessage?.message)
            ? firstMessage.message[0]
            : firstMessage?.message || firstMessage || "Unable to save";
        const property =
            firstMessage?.property || this.inferErrorProperty(message);
        // Error messaging happens here because this method has meaningful error messages
        this.displayErrorMessage(message);
        return { property, message };
    }

    private displayErrorMessage(message: string): void {
        this.toaster.persistentError(
            "Error!",
            message + "\nThese changes will not be saved.",
        );
    }

    private inferErrorProperty(message: string): string {
        if (message.toLowerCase().includes("contributor")) {
            return "contributors";
        }

        return "name";
    }

    /**
     * Handles saving a LearningOutcome
     *
     * @private
     * @param {*} data
     * @param {boolean} [delay]
     * @returns
     * @memberof BuilderStore
     */
    private saveOutcome(data: any, delay?: boolean) {
        this.touched = true;
        // retrieve current cached Map from storage and get the current cached value for given id
        const cache = this.outcomeCache$.getValue();
        const newValue = cache ? Object.assign(cache, data) : data;
        // make verb full lowercase before sending in request for taxonomy comparison
        newValue.verb = newValue.verb?.toLowerCase();

        // if delay is true, combine the new properties with the object in the cache subject
        // the cache subject will automatically call this function again without a delay property
        if (delay) {
            this.outcomeCache$.next(newValue);
        } else {
            // if the outcome isn't saveable or there was no data given to the function, do nothing
            const canSave =
                this.validator.outcomeValidator.outcomeSaveable(newValue.id) ||
                newValue;
            if (!canSave) {
                return;
            }

            // clear the cache here so that new requests start a new cache
            this.outcomeCache$.next(undefined);

            if (this.newOutcomes.get(newValue.id)) {
                // Edits made while the POST is pending stay in the local map
                // and are flushed after the create response supplies its ID.
                if (!this.creatingOutcomes.has(newValue.id)) {
                    this.trackOutcomeCreation(newValue);
                }
            } else {
                // this is an existing outcome, modify it
                this.updateLearningOutcome(newValue);
            }

            if (this.objectCache$.getValue()) {
                this.saveObject(this.objectCache$.getValue());
            }
        }
    }

    private trackOutcomeCreation(
        outcome: Partial<LearningOutcome> & { id: string },
    ): Promise<void> {
        const existingRequest = this.creatingOutcomes.get(outcome.id);
        if (existingRequest) return existingRequest;

        const createRequest = this.createLearningOutcome(outcome).finally(() =>
            this.creatingOutcomes.delete(outcome.id),
        );
        this.creatingOutcomes.set(outcome.id, createRequest);
        return createRequest;
    }

    /**
     * Handles service interaction for creating a LearningOutcome
     *
     * @private
     * @param {LearningOutcome} newOutcome
     * @memberof BuilderStore
     */
    private async createLearningOutcome(
        newOutcome: Partial<LearningOutcome>,
    ): Promise<void> {
        // TODO: If the learning object id does not exist yet (i.e Basic Info not
        // filled out yet) then don't try and create the learning outcome yet.
        // This is a bug if the user refreshes once on the learning outcome tab

        // If the outcome does not have a verb or outcome text then don't try
        // and create the learning outcome yet.
        if (!newOutcome.verb || !newOutcome.text) {
            this.serviceInteraction$.next(false);
            return;
        }

        const localId = newOutcome.id;
        const submittedOutcome = {
            bloom: newOutcome.bloom,
            verb: newOutcome.verb,
            text: newOutcome.text,
            mappings: [...(newOutcome.mappings || [])],
        };

        // Now that we know we're actually making a trip to the db let's set this true
        this.serviceInteraction$.next(true);

        let serviceId: string;
        try {
            const response = await this.outcomeService.addLearningOutcome(
                this.learningObject.id,
                newOutcome as LearningOutcome,
            );
            serviceId = response?.id || response?._id;
            if (!isMongoObjectId(serviceId)) {
                throw new Error(
                    "The outcome create response did not include a valid database ID.",
                );
            }
            this.savedCorrectly = true;
        } catch (_error) {
            this.serviceInteraction$.next(null);
            this.serviceError$.next(BUILDER_ERRORS.INCOMPLETE_OUTCOME);
            return;
        }

        const outcome = this.outcomes.get(localId) as
            | (Partial<LearningOutcome> & { serviceId?: string })
            | undefined;
        if (!outcome) {
            this.newOutcomes.delete(localId);
            this.serviceInteraction$.next(false);
            return;
        }

        // Keep the UUID as the local editor key; use serviceId for API calls.
        outcome.serviceId = serviceId;
        this.newOutcomes.delete(localId);
        this.outcomes.set(localId, outcome);
        this.outcomeEvent.next(this.outcomes);
        this.serviceInteraction$.next(false);

        // Mutations during the POST update the local map. Flush those
        // latest values only after the persisted ID is available.
        const pendingChanges: Record<string, unknown> = {};
        for (const field of ["bloom", "verb", "text", "mappings"] as const) {
            if (
                JSON.stringify(outcome[field]) !==
                JSON.stringify(submittedOutcome[field])
            ) {
                pendingChanges[field] = outcome[field];
            }
        }
        if (Object.keys(pendingChanges).length) {
            try {
                await this.updateLearningOutcome({
                    id: localId,
                    serviceId,
                    ...pendingChanges,
                });
            } catch (_error) {
                // updateLearningOutcome records the existing builder error state.
            }
        }
    }

    /**
     * Handles service interaction for updating a LearningOutcome
     *
     * @private
     * @param {Partial<LearningOutcome>} outcome
     * @memberof BuilderStore
     */
    private async updateLearningOutcome(
        outcome: Partial<LearningOutcome> & { serviceId?: string },
    ): Promise<void> {
        // deep copy the value to modify it before sending it to the service
        const updateValue: Partial<LearningOutcome> & {
            serviceId?: string;
        } = { ...outcome };
        // An editor UUID is only a local map key. Resolve the database ID
        // from the saved outcome when an edit does not include serviceId.
        const storedOutcome = outcome.id
            ? this.outcomes.get(outcome.id)
            : undefined;
        updateValue.id =
            outcome.serviceId || storedOutcome?.serviceId || outcome.id;

        // delete any lingering serviceId properties before sending to service
        delete updateValue.serviceId;
        this.serviceInteraction$.next(true);
        try {
            await this.outcomeService.saveOutcome(updateValue as any);
            this.serviceInteraction$.next(false);
            this.savedCorrectly = true;
        } catch (e) {
            this.serviceInteraction$.next(null);
            this.handleServiceError(
                e as HttpErrorResponse,
                BUILDER_ERRORS.UPDATE_OUTCOME,
            );
            this.savedCorrectly = false;
            throw e;
        }
    }

    /**
     * This functions handles service level errors by setting service error observable
     * If the status code is a 500, then the service failure error is set
     *
     * @private
     * @param {HttpErrorResponse} error
     * @param {BUILDER_ERRORS} builderError
     * @memberof BuilderStore
     */
    private handleServiceError(
        error: HttpErrorResponse,
        builderError: BUILDER_ERRORS,
    ) {
        this.serviceInteraction$.next(null);
        // If Angular's HTTP API has trouble connecting to an external API the status code will be 0
        if (error.status === 0 || error.status === 500) {
            this.serviceError$.next(BUILDER_ERRORS.SERVICE_FAILURE);
        } else if (error.status === 406) {
            this.serviceError$.next(BUILDER_ERRORS.INCOMPLETE_OUTCOME);
        } else {
            this.serviceError$.next(builderError);
        }
    }
}

/**
 * Check if string is valid UUID
 */
function checkIfUUID(str) {
    // Regular expression to check if string is a valid UUID
    // ########-####-####-####-############
    const regexExp =
        /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/gi;

    return regexExp.test(str);
}

function isMongoObjectId(value: unknown): value is string {
    return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}
