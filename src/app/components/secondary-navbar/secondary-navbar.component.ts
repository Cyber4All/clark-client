import { Component, HostListener, OnInit } from "@angular/core";
import { Topic } from "../../../entity";
import { NavbarDropdownService } from "../../core/client-module/navBarDropdown.service";
import { UtilityService } from "../../core/utility-module/utility.service";
import { NgIf, NgFor } from "@angular/common";
import { ContextMenuComponent } from "../../shared/modules/contextmenu/context-menu/context-menu.component";
import { RouterLink } from "@angular/router";
import { CollectionsDropdownComponent } from "../../shared/components/collections-dropdown/collections-dropdown.component";
import {
    NAVBAR_BROWSE_LINKS,
    NAVBAR_DESKTOP_MIN_WIDTH,
} from "../navbar.config";

@Component({
    selector: "clark-secondary-navbar",
    templateUrl: "./secondary-navbar.component.html",
    styleUrls: ["./secondary-navbar.component.scss"],
    providers: [NavbarDropdownService],
    standalone: true,
    imports: [
        NgIf,
        ContextMenuComponent,
        RouterLink,
        NgFor,
        CollectionsDropdownComponent,
    ],
})
export class SecondaryNavbarComponent implements OnInit {
    topicDropdown = false;
    collectionsDropdown = false;
    resourcesDropdown = false;
    browseDropdown = false;
    isDesktop = false;
    readonly browseLinks = NAVBAR_BROWSE_LINKS;

    showNav: boolean;
    topics: Topic[];
    externalResources: {};
    constructor(
        private dropdowns: NavbarDropdownService,
        public utilityService: UtilityService,
    ) {}

    async ngOnInit(): Promise<void> {
        this.dropdowns.getTopicList();
        this.resizeWindow();
        this.dropdowns.topicDropdown.subscribe((val) => {
            this.topicDropdown = val;
        });
        this.dropdowns.collectionsDropdown.subscribe((val) => {
            this.collectionsDropdown = val;
        });
        this.dropdowns.resourcesDropdown.subscribe((val) => {
            this.resourcesDropdown = val;
        });
        this.dropdowns.browseDropdown.subscribe((val) => {
            this.browseDropdown = val;
        });
        this.dropdowns.showNavbars.subscribe((val) => {
            this.showNav = val;
        });
        this.dropdowns.topics.subscribe((val) => {
            this.topics = val.sort((a, b) => {
                if (a.name < b.name) {
                    return -1;
                }
                if (a.name > b.name) {
                    return 1;
                }
                return 0;
            });
        });
        this.externalResources = this.dropdowns.externalResources;
        this.dropdowns.setNavbarStatus();
    }

    @HostListener("window:resize")
    resizeWindow() {
        this.isDesktop = window.innerWidth >= NAVBAR_DESKTOP_MIN_WIDTH;
    }
}
