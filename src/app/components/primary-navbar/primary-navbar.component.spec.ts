import { Component, EventEmitter, Input, Output } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { RouterTestingModule } from "@angular/router/testing";
import { RouterLink } from "@angular/router";
import { By } from "@angular/platform-browser";
import { BehaviorSubject, of } from "rxjs";
import { AuthService } from "app/core/auth-module/auth.service";
import { UserService } from "app/core/user-module/user.service";
import { NavbarDropdownService } from "app/core/client-module/navBarDropdown.service";
import { ContextMenuComponent } from "../../shared/modules/contextmenu/context-menu/context-menu.component";
import { SearchComponent } from "../search/search.component";
import { PrimaryNavbarComponent } from "./primary-navbar.component";

@Component({ selector: "clark-search", template: "", standalone: true })
class SearchStubComponent {}

@Component({
    selector: "clark-context-menu",
    template: "<ng-content></ng-content>",
    standalone: true,
})
class ContextMenuStubComponent {
    @Input() anchor: HTMLElement;
    @Output() close = new EventEmitter<void>();
}

describe("PrimaryNavbarComponent without Notifications", () => {
    let fixture: ComponentFixture<PrimaryNavbarComponent>;
    let loggedIn: BehaviorSubject<boolean>;
    let http: HttpTestingController;

    beforeEach(async () => {
        loggedIn = new BehaviorSubject(true);
        await TestBed.configureTestingModule({
            imports: [
                PrimaryNavbarComponent,
                RouterTestingModule,
                HttpClientTestingModule,
            ],
            providers: [
                {
                    provide: AuthService,
                    useValue: {
                        user: {
                            username: "test-user",
                            userId: "test-id",
                            email: "test@example.com",
                        },
                        username: "test-user",
                        headerName: "Test",
                        isLoggedIn: loggedIn,
                        hasCuratorAccess: () => false,
                        hasEditorAccess: () => false,
                        logout: jest.fn(),
                    },
                },
                {
                    provide: UserService,
                    useValue: { getGravatarImage: () => "" },
                },
            ],
        })
            .overrideComponent(PrimaryNavbarComponent, {
                remove: { imports: [SearchComponent, ContextMenuComponent] },
                add: {
                    imports: [SearchStubComponent, ContextMenuStubComponent],
                },
            })
            .overrideComponent(PrimaryNavbarComponent, {
                set: {
                    providers: [
                        {
                            provide: NavbarDropdownService,
                            useValue: {
                                getTopicList: jest.fn(),
                                setNavbarStatus: jest.fn(),
                                isMHamburger: of(true),
                                userDropdown: of(true),
                                resourcesDropdown: of(false),
                                isMSearch: of(false),
                                topicDropdown: of(false),
                                showNavbars: of(true),
                                topics: of([]),
                                externalResources: [],
                            },
                        },
                    ],
                },
            })
            .compileComponents();
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(PrimaryNavbarComponent);
        fixture.detectChanges();
    });

    afterEach(() => {
        http.expectNone((req) => req.url.includes("/notifications"));
        http.verify();
        fixture.destroy();
        loggedIn.complete();
    });

    function links(): string[] {
        return fixture.debugElement
            .queryAll(By.directive(RouterLink))
            .map((el) => el.injector.get(RouterLink).urlTree.toString());
    }

    it.each([true, false])(
        "preserves signed-in navigation without notification UI (desktop=%s)",
        (desktop) => {
            fixture.componentInstance.isDesktop = desktop;
            fixture.detectChanges();
            expect(links()).toContain("/download-history");
            expect(links()).toContain("/playlists?userId=test-id");
            if (desktop) {
                expect(links()).toContain("/onion/dashboard");
            }
            expect(links().some((url) => url.includes("/notifications"))).toBe(
                false,
            );
            expect(
                fixture.nativeElement.querySelector(
                    ".notifications, clark-notification-card",
                ),
            ).toBeNull();
        },
    );

    it.each([true, false])(
        "preserves sign-in and registration (desktop=%s)",
        (desktop) => {
            loggedIn.next(false);
            fixture.componentInstance.isDesktop = desktop;
            fixture.detectChanges();
            expect(links()).toContain("/auth/login");
            expect(links()).toContain("/auth/register");
        },
    );
});
