import { Component, HostListener, OnInit } from "@angular/core";
import { AuthService } from "app/core/auth-module/auth.service";
import { UserService } from "app/core/user-module/user.service";
import { NavbarDropdownService } from "app/core/client-module/navBarDropdown.service";
import {
    Router,
    NavigationStart,
    Event as NavigationEvent,
    RouterLink,
} from "@angular/router";
import { Topic } from "../../../entity";
import { NotificationService } from "app/core/notification-module/notification.service";
import { UtilityService } from "app/core/utility-module/utility.service";
import {
    AsyncPipe,
    NgIf,
    NgStyle,
    NgClass,
    NgFor,
    NgTemplateOutlet,
    TitleCasePipe,
} from "@angular/common";
import { SearchComponent } from "../search/search.component";
import { ContextMenuComponent } from "../../shared/modules/contextmenu/context-menu/context-menu.component";
import { ActivateDirective } from "../../shared/directives/activate.directive";
import { SkipLinkComponent } from "../../shared/components/skip-link/skip-link.component";
import {
    NAVBAR_BROWSE_LINKS,
    NAVBAR_DESKTOP_MIN_WIDTH,
} from "../navbar.config";

@Component({
    selector: "clark-primary-navbar",
    templateUrl: "./primary-navbar.component.html",
    styleUrls: ["./primary-navbar.component.scss"],
    providers: [NavbarDropdownService],
    standalone: true,
    imports: [
        AsyncPipe,
        NgIf,
        RouterLink,
        SearchComponent,
        NgStyle,
        ContextMenuComponent,
        ActivateDirective,
        NgClass,
        NgFor,
        SkipLinkComponent,
        NgTemplateOutlet,
        TitleCasePipe,
    ],
})
export class PrimaryNavbarComponent implements OnInit {
    showNav: boolean;
    userDropdown: boolean;
    isLoggedIn: boolean;
    isDesktop: boolean;
    isMSearch: boolean;
    isMHamburger: boolean;
    showTopics: boolean;
    showResources: boolean;
    topics: Topic[];
    readonly browseLinks = NAVBAR_BROWSE_LINKS;
    externalResources: { name: string; link: string }[];
    levelChoice: string;
    redirectUrl: string;
    // levelsDropdown: boolean;

    get isPlaylistsRoute(): boolean {
        return this.router.url.split(/[?#]/)[0] === "/playlists";
    }

    @HostListener("window:resize")
    resizeWindow() {
        this.isDesktop = window.innerWidth >= NAVBAR_DESKTOP_MIN_WIDTH;
    }

    constructor(
        private auth: AuthService,
        private dropdowns: NavbarDropdownService,
        private userService: UserService,
        private notificationService: NotificationService,
        private router: Router,
        protected utilityService: UtilityService,
    ) {
        if (!this.auth.user) {
            this.router.events.subscribe((event: NavigationEvent) => {
                if (event instanceof NavigationStart) {
                    const url = event.url.split("/");
                    if (url[1] !== "auth") {
                        this.redirectUrl = event.url;
                        localStorage.setItem("ssoRedirect", this.redirectUrl);
                    }
                }
            });
        }
    }

    async ngOnInit(): Promise<void> {
        this.dropdowns.getTopicList();
        this.resizeWindow();
        this.auth.isLoggedIn.subscribe((val) => {
            this.isLoggedIn = val;
        });
        this.dropdowns.isMHamburger.subscribe((val) => {
            this.isMHamburger = val;
        });
        this.dropdowns.userDropdown.subscribe((val) => {
            this.userDropdown = val;
        });
        this.dropdowns.resourcesDropdown.subscribe((val) => {
            this.showResources = val;
        });
        this.dropdowns.isMSearch.subscribe((val) => {
            this.isMSearch = val;
        });
        this.dropdowns.topicDropdown.subscribe((val) => {
            this.showTopics = val;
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

        //DO NOT REMOVE - refactor for future use
        // this.dropdowns.levelsDropdown.subscribe(val => {
        //   this.levelsDropdown = val;
        // });
    }

    gravatarImage(size): string {
        return this.userService.getGravatarImage(this.auth.user.email, size);
    }
}
