import { DecimalPipe } from "@angular/common";
import {
    ChangeDetectionStrategy,
    Component,
    OnInit,
    signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { SearchService } from "app/core/learning-object-module/search/search.service";
import { GoogleTagService } from "../google-tag.service";

@Component({
    selector: "clark-clarkmas-banner",
    standalone: true,
    imports: [DecimalPipe, RouterLink],
    templateUrl: "./clarkmas-banner.component.html",
    styleUrl: "./clarkmas-banner.component.scss",
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClarkmasBannerComponent implements OnInit {
    readonly numReleasedObjects = signal(0);

    constructor(
        private searchService: SearchService,
        private googleTagService: GoogleTagService,
    ) {}

    async ngOnInit(): Promise<void> {
        try {
            const { total } = await this.searchService.getLearningObjects({
                status: ["released"],
            });
            this.numReleasedObjects.set(Math.floor(total / 10) * 10);
        } catch {
            // Keep the same zero-count fallback as the original splash.
        }
    }

    trackBrowse(): void {
        this.googleTagService.triggerGoogleTagEvent(
            "browse_learning_objects",
            "homepageRedirect",
            "splashBrowse",
        );
    }
}
