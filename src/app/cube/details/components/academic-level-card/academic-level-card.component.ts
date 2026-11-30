import { Component, Input } from "@angular/core";
import { NgFor, NgClass, NgIf, TitleCasePipe } from "@angular/common";

@Component({
    selector: "clark-academic-level-card",
    templateUrl: "./academic-level-card.component.html",
    styleUrls: ["./academic-level-card.component.scss"],
    imports: [NgFor, NgClass, NgIf, TitleCasePipe],
})
export class AcademicLevelCardComponent {
    @Input() category: string;
    @Input() academicLevels: { [name: string]: boolean };

    getSortedLevels(): string[] {
        const sortedLevels = Object.keys(this.academicLevels);
        return sortedLevels;
    }
}
