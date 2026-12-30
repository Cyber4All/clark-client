import {
    Component,
    Output,
    EventEmitter,
    Input,
    OnDestroy,
} from "@angular/core";
import { Subject } from "rxjs";
import { takeUntil, debounceTime, distinctUntilChanged } from "rxjs/operators";
import { FormsModule } from "@angular/forms";
@Component({
    selector: "clark-dashboard-search",
    templateUrl: "./search.component.html",
    styleUrls: ["./search.component.scss"],
    standalone: true,
    imports: [FormsModule],
})
export class SearchComponent implements OnDestroy {
    @Input() value: string;
    @Output() text: EventEmitter<string> = new EventEmitter();
    readonly searchString$ = new Subject<string>();
    componentDestroyed$: Subject<void> = new Subject();

    constructor() {
        this.searchString$
            .pipe(
                debounceTime(650),
                distinctUntilChanged(),
                takeUntil(this.componentDestroyed$),
            )
            .subscribe((value) => this.text.emit(value));
    }

    ngOnDestroy() {
        this.componentDestroyed$.next();
        this.componentDestroyed$.unsubscribe();
    }
}
