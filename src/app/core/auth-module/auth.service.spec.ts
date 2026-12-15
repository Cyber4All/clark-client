import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { CookieService } from "ngx-cookie-service";
import { of } from "rxjs";
import { OrganizationStore } from "../organization-module/organization.store";
import { AUTH_ROUTES } from "./auth.routes";
import { AuthService, AuthUser, Tokens } from "./auth.service";
import { EncryptionService } from "./encryption.service";

describe("AuthService", () => {
    let service: AuthService;
    let httpMock: HttpTestingController;

    const tokens: Tokens = {
        bearer: "bearer-token",
        openId: { IdentityId: "identity-id", Token: "open-id-token" },
    };
    const encryptionService = {
        encryptRSA: jest.fn().mockResolvedValue({ encrypted: true }),
        encryptPayload: jest.fn().mockResolvedValue({ encrypted: true }),
    };
    const cookieService = {
        get: jest.fn().mockReturnValue(""),
        set: jest.fn(),
        delete: jest.fn(),
    };
    const organizationStore = {
        organizationName$: jest.fn().mockReturnValue(of("")),
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [
                AuthService,
                { provide: EncryptionService, useValue: encryptionService },
                { provide: CookieService, useValue: cookieService },
                { provide: OrganizationStore, useValue: organizationStore },
            ],
        });
        service = TestBed.inject(AuthService);
        httpMock = TestBed.inject(HttpTestingController);
        localStorage.clear();
        jest.clearAllMocks();
    });

    afterEach(() => httpMock.verify());

    it("normalizes the login id response to userId", async () => {
        const login = service.login({
            username: "playlist-owner",
            password: "password",
        });
        await Promise.resolve();

        const request = httpMock.expectOne(AUTH_ROUTES.LOGIN());
        expect(request.request.method).toBe("POST");
        request.flush({
            id: "login-user-id",
            username: "playlist-owner",
            name: "Playlist Owner",
            email: "owner@example.com",
            accessGroups: ["user"],
            tokens,
        });

        const user = await login;
        expect(user).toBeInstanceOf(AuthUser);
        expect(user.userId).toBe("login-user-id");
        expect(service.user.userId).toBe("login-user-id");
        expect(service.user.accessGroups).toEqual(["user"]);
    });

    it("preserves the token validation userId response", async () => {
        const validation = service.validateToken();

        const request = httpMock.expectOne(AUTH_ROUTES.DECODE_TOKEN());
        expect(request.request.method).toBe("GET");
        request.flush({
            userId: "token-user-id",
            username: "playlist-owner",
            name: "Playlist Owner",
            email: "owner@example.com",
            accessGroups: ["user"],
        });

        await validation;
        expect(service.user).toBeInstanceOf(AuthUser);
        expect(service.user.userId).toBe("token-user-id");
        expect(service.user.accessGroups).toEqual(["user"]);
    });
});
