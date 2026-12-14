import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter, RouterLink } from "@angular/router";
import { By } from "@angular/platform-browser";
import { BehaviorSubject } from "rxjs";
import { AuthService } from "app/core/auth-module/auth.service";
import { TopicsService } from "app/core/learning-object-module/topics/topics.service";
import { NotificationService } from "app/core/notification-module/notification.service";
import { UserService } from "app/core/user-module/user.service";
import { UtilityService } from "app/core/utility-module/utility.service";

import { PrimaryNavbarComponent } from "./primary-navbar.component";

describe("PrimaryNavbarComponent", () => {
    const innerWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
    let fixture: ComponentFixture<PrimaryNavbarComponent>;
    let root: HTMLElement;
    let auth: {
        user?: { username: string; userId: string };
        isLoggedIn: BehaviorSubject<boolean>;
        headerName: string;
        hasCuratorAccess: jest.Mock;
        hasEditorAccess: jest.Mock;
        logout: jest.Mock;
    };

    function click(selector: string): void {
        root.querySelector<HTMLElement>(selector).click();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        auth = {
            isLoggedIn: new BehaviorSubject(false),
            headerName: "Test User",
            hasCuratorAccess: jest.fn().mockReturnValue(false),
            hasEditorAccess: jest.fn().mockReturnValue(false),
            logout: jest.fn(),
        };
        await TestBed.configureTestingModule({
            imports: [PrimaryNavbarComponent],
            providers: [
                provideRouter([]),
                provideNoopAnimations(),
                { provide: AuthService, useValue: auth },
                { provide: NotificationService, useValue: {} },
                {
                    provide: UserService,
                    useValue: { getGravatarImage: jest.fn() },
                },
                { provide: UtilityService, useValue: {} },
                {
                    provide: TopicsService,
                    useValue: { getTopics: jest.fn().mockResolvedValue([]) },
                },
            ],
        }).compileComponents();
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(PrimaryNavbarComponent);
        root = fixture.nativeElement;
    });

    function setWidth(width: number): void {
        Object.defineProperty(window, "innerWidth", { value: width });
        window.dispatchEvent(new Event("resize"));
        fixture.detectChanges();
    }

    afterEach(() => Object.defineProperty(window, "innerWidth", innerWidth));

    it("shows the CLARK home link and desktop browse destinations in the mobile drawer", () => {
        setWidth(824);
        click('[aria-controls="mobile-menu"]');
        expect(root.querySelector(".drawer-logo")?.getAttribute("href")).toBe(
            "/home",
        );
        expect(root.querySelector(".drawer-logo")?.textContent.trim()).toBe(
            "CLARK",
        );
        click(".menu-toggle");
        const drawer = root.querySelector("#mobile-menu");
        expect(
            drawer.querySelector('a[href="/browse"]')?.textContent,
        ).toContain("Browse Curriculum");
        expect(
            drawer.querySelector('a[href="/playlists"]')?.textContent,
        ).toContain("Browse Playlists");
        expect(drawer.textContent).toContain("Browse Resources");
        expect(drawer.textContent).toContain("Other Resources");
        const collections = fixture.debugElement
            .queryAll(By.directive(RouterLink))
            .find(
                ({ nativeElement }) =>
                    nativeElement.textContent.trim() === "Collections",
            );
        expect(collections.injector.get(RouterLink).urlTree.toString()).toBe(
            "/c",
        );

        setWidth(825);
        expect(root.querySelector(".desktop-navbar")).toBeTruthy();
        expect(root.querySelector("#mobile-menu")).toBeNull();
    });

    it("uses the same role-gated account entries as the desktop dropdown", () => {
        auth.user = { username: "test-user", userId: "user-id" };
        auth.isLoggedIn.next(true);
        setWidth(390);
        click('[aria-controls="mobile-menu"]');
        const drawer = root.querySelector("#mobile-menu");
        expect(drawer.textContent).not.toContain("Curator Dashboard");
        auth.hasCuratorAccess.mockReturnValue(true);
        fixture.detectChanges();
        const mobileEntries = Array.from(
            drawer.querySelectorAll(".user .menu-items li"),
        ).map((item) => item.textContent.trim());
        expect(mobileEntries).toEqual([
            "Curator Dashboard",
            "Download History",
            "Dashboard",
            "Profile",
            "My Playlist",
            "Change Password",
            "Sign Out",
        ]);

        setWidth(825);
        click(".desktop-navbar .username");
        const desktopEntries = Array.from(
            document.querySelectorAll(".context-popup .menu-items li"),
        ).map((item) => item.textContent.trim());
        expect(desktopEntries).toEqual(mobileEntries);
    });

    it("keeps the search panel mounted and makes it inert during dismissal", () => {
        setWidth(390);
        const panel = root.querySelector("#mobile-search");
        click('[aria-controls="mobile-search"]');
        expect(panel.classList.contains("active")).toBe(true);
        expect(panel.hasAttribute("inert")).toBe(false);
        click(".close-icon");
        expect(root.querySelector("#mobile-search")).toBe(panel);
        expect(panel.classList.contains("active")).toBe(false);
        expect(panel.hasAttribute("inert")).toBe(true);

        click('[aria-controls="mobile-search"]');
        click(".slideout-underlay");
        expect(panel.hasAttribute("inert")).toBe(true);
    });
});
