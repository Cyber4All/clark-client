import {
    Component,
    OnInit,
    ElementRef,
    ViewChild,
    OnDestroy,
} from "@angular/core";
import { Router, ActivatedRoute, NavigationEnd } from "@angular/router";
import { Subject } from "rxjs";
import { COPY } from "./search.copy";
import { takeUntil, filter, debounceTime } from "rxjs/operators";
import { NavbarService } from "app/core/client-module/navbar.service";
import { FormsModule } from "@angular/forms";
import { ActivateDirective } from "../../shared/directives/activate.directive";
import { LearningObject } from "entity/learning-object/learning-object";
import { SearchService } from "app/core/learning-object-module/search/search.service";
import { NgIf, NgTemplateOutlet, NgFor } from "@angular/common";
import { VirtualScrollerModule } from "@iharbeck/ngx-virtual-scroller";
import { VirtualScrollerComponent } from "@iharbeck/ngx-virtual-scroller";
import { OrderBy } from "../../interfaces/query";
import {
    trigger,
    transition,
    style,
    animate,
    query,
    animateChild,
    sequence,
} from "@angular/animations";

@Component({
    selector: "clark-search",
    templateUrl: "./search.component.html",
    styleUrls: ["./search.component.scss"],
    standalone: true,
    imports: [
        FormsModule,
        ActivateDirective,
        NgIf,
        NgTemplateOutlet,
        NgFor,
        VirtualScrollerModule,
    ],
    animations: [
        trigger("fade", [
            transition(":enter", [
                style({ opacity: 0 }),
                animate("100ms", style({ opacity: 1 })),
            ]),
            transition(":leave", [
                style({ opacity: 1 }),
                animate("100ms", style({ opacity: 0 })),
            ]),
        ]),
        trigger("scale", [
            transition(":enter", [
                style({ transform: "scale(0.8)", opacity: 0 }),
                sequence([
                    animate(
                        "100ms 70ms ease-out",
                        style({ transform: "scale(1)", opacity: 1 }),
                    ),
                    query("@*", animateChild(), { optional: true }),
                ]),
            ]),
            transition(":leave", [
                style({ transform: "scale(1)", opacity: 1 }),
                animate(
                    "100ms ease-out",
                    style({ transform: "scale(0.8)", opacity: 0 }),
                ),
            ]),
        ]),
    ],
})
export class SearchComponent implements OnInit, OnDestroy {
    copy = COPY;

    @ViewChild("searchInput") searchInput: ElementRef;
    @ViewChild("optionOneSwitch") optionOneSwitch: ElementRef;
    @ViewChild("optionTwoSwitch") optionTwoSwitch: ElementRef;

    searchValue = "";
    textQuery: boolean;
    searchResults: LearningObject[] = [];
    learningObjectSearchInput$: Subject<string> = new Subject();

    // flags
    selected = 1;
    selectedSource: string;
    toggled = false;

    destroyed$: Subject<void> = new Subject();

    // search query string, modeled to the search
    query: string;

    // true if dropdown results should be shown, false if they should be hidden
    showDropdown: boolean;
    // true if the component is actively querying the services, false otherwise
    loading: boolean;

    // This is passed to the mappings-filter component, which will subscribe to it. On event, the component will close all dropdowns
    closeMappingsDropdown: Subject<any> = new Subject();
    focusMappingsDropdown: Subject<any> = new Subject();
    blurMappingsDropdown: Subject<any> = new Subject();
    descriptionText =
        this.selected === 1
            ? "Search for learning objects by organization, user, or keyword/phrase."
            : "Search for learning objects by mapped guidelines";

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private navService: NavbarService,
        private searchService: SearchService,
    ) {}

    ngOnInit() {
        // force search bar to reflect current search on browse page when navigating by url query parameters
        this.router.events
            .pipe(
                filter((x) => x instanceof NavigationEnd),
                takeUntil(this.destroyed$),
            )
            .subscribe((x: NavigationEnd) => {
                const textParam = this.route.snapshot.queryParamMap.get("text");

                // if we're on the browse page, check query params for new text paran and repopulate
                if (x.url.match(/\/browse.*/)) {
                    if (textParam) {
                        this.searchValue = textParam;
                    } else {
                        this.searchValue = "";
                    }
                }
            });

        this.navService.query.subscribe((change: boolean) => {
            if (change) {
                this.searchValue = "";
                this.navService.query.next(false);
            }
        });

        // subscribe to the search input and fire search after debounce
        this.learningObjectSearchInput$
            .pipe(debounceTime(650), takeUntil(this.destroyed$))
            .subscribe((val: string) => {
                this.searchObjects(val.trim());
            });

        this.learningObjectSearchInput$
            .pipe(takeUntil(this.destroyed$))
            .subscribe((val: string) => {
                this.query = val;
                if (val && val !== "") {
                    this.showDropdown = true;
                    this.loading = true;
                } else {
                    this.clearSearch();
                    this.showDropdown = false;
                    this.loading = false;
                }
            });
    }

    togglePlaceholder() {
        if (this.searchValue.length === 0) {
            (
                document.getElementById(
                    "clark-search-input",
                ) as HTMLInputElement
            ).placeholder = "Search...";
        } else {
            // subscribe to the search input and fire search after debounce
            this.learningObjectSearchInput$
                .pipe(debounceTime(650), takeUntil(this.destroyed$))
                .subscribe((val: string) => {
                    this.searchObjects(val.trim());
                });

            this.learningObjectSearchInput$
                .pipe(takeUntil(this.destroyed$))
                .subscribe((val: string) => {
                    this.query = val;
                    if (val && val !== "") {
                        this.showDropdown = true;
                        this.loading = true;
                    } else {
                        this.clearSearch();
                        this.showDropdown = false;
                        this.loading = false;
                    }
                });
        }
    }

    /**
     * Searches Browse using the typed query or the selected suggestion.
     */
    performSearch(searchbar: HTMLInputElement, query = searchbar.value): void {
        const text = query.trim();
        searchbar.value = text;
        if (text.length) {
            searchbar.blur();

            const params = {
                // Keep explicit rating sorting; other searches retain relevance ordering.
                ...this.route.snapshot.queryParams,
                text,
                currPage: 1,
                orderBy:
                    this.route.snapshot.queryParams.orderBy === OrderBy.Rating
                        ? OrderBy.Rating
                        : OrderBy.None,
            };

            this.router.navigate(["/browse"], {
                queryParams: params,
            });
        }
        this.closeResults();
    }

    ngOnDestroy() {
        this.destroyed$.next();
        this.destroyed$.unsubscribe();
    }

    clearSearch() {
        this.query = "";
        this.searchResults = [];
        this.loading = false;
        this.closeResults();
    }

    protected closeResults(): void {
        this.activeResultIndex = -1;
        this.showDropdown = false;
    }

    selectActiveResult(
        event: KeyboardEvent,
        searchbar: HTMLInputElement,
    ): void {
        if (event.isComposing || !this.activeResultId) {
            return;
        }

        const name = this.searchResults[this.activeResultIndex]?.name?.trim();
        if (!name) {
            return;
        }

        event.preventDefault();
        this.searchValue = name;
        this.performSearch(searchbar, name);
    }

    selectClickResult(
        learningObjectName: string,
        searchbar: HTMLInputElement,
    ): void {
        this.searchValue = learningObjectName;
        this.performSearch(searchbar, learningObjectName);
    }

    searchObjects(query: string) {
        if (query && query !== "") {
            this.searchService
                .getLearningObjects({
                    text: query,
                    status: [LearningObject.Status.RELEASED],
                })
                .then((results) => {
                    this.activeResultIndex = -1;
                    this.searchResults = results.learningObjects;
                    this.loading = false;
                });
        }
    }

    @ViewChild("searchResultsScroller")
    resultsScroller?: VirtualScrollerComponent;

    private static nextResultsId = 0;
    readonly resultsId = `clark-search-results-${SearchComponent.nextResultsId++}`;

    activeResultIndex = -1;

    get activeResultId(): string | null {
        const scroller = this.resultsScroller;
        if (!this.resultsOpen || !scroller || this.activeResultIndex < 0) {
            return null;
        }

        const first = scroller.viewPortInfo.startIndexWithBuffer;
        return this.activeResultIndex >= first &&
            this.activeResultIndex <
                first + (scroller.viewPortItems?.length ?? 0)
            ? `${this.resultsId}-${this.activeResultIndex}`
            : null;
    }

    get resultsOpen(): boolean {
        return (
            this.showDropdown && !this.loading && this.searchResults.length > 0
        );
    }

    moveResult(event: KeyboardEvent, direction: -1 | 1): void {
        const scroller = this.resultsScroller;
        if (!this.resultsOpen || !scroller || event.isComposing) {
            return;
        }

        event.preventDefault();

        const last = this.searchResults.length - 1;
        this.activeResultIndex =
            this.activeResultIndex === -1
                ? direction === 1
                    ? 0
                    : last
                : Math.max(
                      0,
                      Math.min(last, this.activeResultIndex + direction),
                  );

        const { startIndex, endIndex } = scroller.viewPortInfo;
        if (
            this.activeResultIndex < startIndex ||
            this.activeResultIndex > endIndex
        ) {
            scroller.scrollToIndex(this.activeResultIndex, true, 0, 0);
        }
    }
}
