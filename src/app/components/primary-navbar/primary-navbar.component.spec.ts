import { HttpClientTestingModule } from "@angular/common/http/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { DebugElement, getDebugNode } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { RouterLink } from "@angular/router";
import { RouterTestingModule } from "@angular/router/testing";
import { BehaviorSubject } from "rxjs";
import { AuthService, AuthUser } from "app/core/auth-module/auth.service";
import { NavbarDropdownService } from "app/core/client-module/navBarDropdown.service";
import { NotificationService } from "app/core/notification-module/notification.service";
import { UserService } from "app/core/user-module/user.service";
import { PrimaryNavbarComponent } from "./primary-navbar.component";

describe("PrimaryNavbarComponent", () => {
    let component: PrimaryNavbarComponent;
    let fixture: ComponentFixture<PrimaryNavbarComponent>;

    const auth = {
        user: new AuthUser({
            id: "authenticated-user-id",
            username: "playlist-owner",
            name: "Playlist Owner",
            email: "owner@example.com",
            accessGroups: ["user"],
        }),
        isLoggedIn: new BehaviorSubject(true),
        headerName: "Playlist Owner",
        username: "playlist-owner",
        hasCuratorAccess: jest.fn().mockReturnValue(false),
        hasEditorAccess: jest.fn().mockReturnValue(false),
        logout: jest.fn(),
    };
    const dropdowns = {
        isMHamburger: new BehaviorSubject(false),
        isMSearch: new BehaviorSubject(false),
        userDropdown: new BehaviorSubject(true),
        resourcesDropdown: new BehaviorSubject(false),
        topicDropdown: new BehaviorSubject(false),
        showNavbars: new BehaviorSubject(true),
        topics: new BehaviorSubject([]),
        externalResources: [],
        getTopicList: jest.fn(),
        setNavbarStatus: jest.fn(),
        toggleUserDropdown: jest.fn(),
        toggleMobileSearch: jest.fn(),
        toggleMobileHamburger: jest.fn(),
        closeAll: jest.fn(),
        closeMobileMenus: jest.fn(),
        toggleTopicDropdown: jest.fn(),
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                PrimaryNavbarComponent,
                RouterTestingModule,
                HttpClientTestingModule,
                NoopAnimationsModule,
            ],
            providers: [
                { provide: AuthService, useValue: auth },
                {
                    provide: UserService,
                    useValue: {
                        getGravatarImage: jest.fn().mockReturnValue("avatar"),
                    },
                },
                { provide: NotificationService, useValue: {} },
            ],
        })
            .overrideComponent(PrimaryNavbarComponent, {
                set: {
                    providers: [
                        {
                            provide: NavbarDropdownService,
                            useValue: dropdowns,
                        },
                    ],
                },
            })
            .compileComponents();

        dropdowns.userDropdown.next(false);
        dropdowns.isMHamburger.next(false);
        fixture = TestBed.createComponent(PrimaryNavbarComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    function getMyPlaylistLink(): RouterLink {
        const fixtureLink = fixture.debugElement
            .queryAll(By.directive(RouterLink))
            .find((element) =>
                element.nativeElement.textContent.includes("My Playlist"),
            );
        if (fixtureLink) {
            return fixtureLink.injector.get(RouterLink);
        }

        // The desktop context menu renders in an overlay attached to body,
        // outside the component fixture's debug-element tree.
        const overlayLink = Array.from(
            document.body.querySelectorAll("li"),
        ).find((element) => element.textContent.includes("My Playlist"));
        expect(overlayLink).toBeDefined();
        return (getDebugNode(overlayLink) as DebugElement).injector.get(
            RouterLink,
        );
    }

    it("should create", () => {
        expect(component).toBeTruthy();
    });

    it("includes userId in the desktop My Playlist link", () => {
        component.isDesktop = true;
        dropdowns.userDropdown.next(true);
        fixture.detectChanges();

        expect(getMyPlaylistLink().urlTree.toString()).toBe(
            "/playlists?userId=authenticated-user-id",
        );
    });

    it("includes userId in the mobile My Playlist link", () => {
        component.isDesktop = false;
        dropdowns.isMHamburger.next(true);
        fixture.detectChanges();

        expect(getMyPlaylistLink().urlTree.toString()).toBe(
            "/playlists?userId=authenticated-user-id",
        );
    });
});
