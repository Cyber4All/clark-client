import { Component, OnInit } from "@angular/core";
import { RouterOutlet } from "@angular/router";

@Component({
    selector: "clark-auth",
    templateUrl: "./auth.component.html",
    styleUrls: ["./auth.component.scss"],
    imports: [RouterOutlet],
})
export class AuthComponent implements OnInit {
    constructor() {}

    ngOnInit(): void {}
}
