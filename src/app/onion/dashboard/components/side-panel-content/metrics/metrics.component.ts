import { Component, OnInit, Input } from "@angular/core";
import { LearningObject } from "@entity";
import { RatingStarsComponent } from "../../../../../shared/components/rating-stars/rating-stars.component";

@Component({
    selector: "clark-metrics",
    templateUrl: "./metrics.component.html",
    styleUrls: ["./metrics.component.scss"],
    imports: [RatingStarsComponent],
})
export class MetricsComponent implements OnInit {
    @Input() learningObject: LearningObject;
    constructor() {}

    ngOnInit() {}
}
