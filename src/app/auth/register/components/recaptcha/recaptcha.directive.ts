import { EventEmitter, forwardRef, OnInit, AfterViewInit } from "@angular/core";
import { Output } from "@angular/core";
import { ElementRef, Injector, NgZone } from "@angular/core";
import { Input } from "@angular/core";
import { Directive } from "@angular/core";
import {
    ControlValueAccessor,
    NgControl,
    UntypedFormControl,
    Validators,
    NG_VALUE_ACCESSOR,
} from "@angular/forms";
import { UserService } from "app/core/user-module/user.service";

export interface ReCaptchaConfig {
    theme?: "dark" | "light";
    type?: "audio" | "image";
    size?: "compact" | "normal";
    tabindex?: number;
}
declare const grecaptcha: any;

declare global {
    interface Window {
        grecaptcha: any;
        reCaptchaLoad: () => void;
    }
}

@Directive({
    selector: "[ngRecaptcha]",
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => RecaptchaDirective),
            multi: true,
        },
        UserService,
    ],
    standalone: true,
})
export class RecaptchaDirective
    implements OnInit, AfterViewInit, ControlValueAccessor
{
    @Input() key: string;
    @Input() config: ReCaptchaConfig = {};
    @Input() lang: string;

    @Output() captchaResponse = new EventEmitter<string>();
    @Output() captchaSuccess = new EventEmitter<boolean>();

    @Output() captchaExpired = new EventEmitter();

    private control: UntypedFormControl;
    private widgetId: number;

    private onChange: (value: string) => void;
    private onTouched: (value: string) => void;

    constructor(
        private element: ElementRef,
        private ngZone: NgZone,
        private injector: Injector,
        private userService: UserService,
    ) {}

    ngOnInit() {
        this.registerReCaptchaCallback();
        this.addScript();
    }

    /**
     * Create the callback function that will be called when the reCaptcha is loaded
     */
    registerReCaptchaCallback() {
        window.reCaptchaLoad = () => {
            const config = {
                ...this.config,
                sitekey: this.key,
                callback: this.onSuccess.bind(this),
                "expired-callback": this.onExpired.bind(this),
            };
            this.widgetId = this.render(this.element.nativeElement, config);
        };
    }

    ngAfterViewInit() {
        // FormControl instances are not DI providers; resolve the bound control
        // through NgControl (provided by [formControl]/formControlName/ngModel).
        // Looked up lazily to avoid a circular dependency with NG_VALUE_ACCESSOR.
        const ngControl = this.injector.get(NgControl, null);
        this.control = ngControl?.control as UntypedFormControl;
        if (this.control) {
            this.setValidators();
        }
    }

    /**
     * Useful for multiple captcha
     *
     * @returns {number}
     */
    getId() {
        return this.widgetId;
    }

    /**
     * Calling the setValidators doesn't trigger any update or value change event.
     * Therefore, we need to call updateValueAndValidity to trigger the update
     */
    private setValidators() {
        this.control.setValidators(Validators.required);
        this.control.updateValueAndValidity();
    }

    /**
     * Function inherited by ControlValueAccessor; writes a new value to the obj
     *
     * @param obj The obj whose value will change
     */
    writeValue(obj: any): void {}

    /**
     * Function inherited by ControlValueAccessor
     * Registers a callback function that is called when the controls value changes
     *
     * @param fn The callback function
     */
    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    /**
     * Function inherited by ControlValueAccessor
     * Registers a callback function that is called by the froms API on init
     *
     * @param fn The callback function
     */
    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    /**
     * Run a function when the captcha expires after being idle
     */
    onExpired() {
        this.ngZone.run(() => {
            this.captchaExpired.emit();
            this.onChange(null);
            this.onTouched(null);
            this.captchaSuccess.emit(false);
        });
    }

    /**
     * Run a function when the user has successfully completed the captcha
     */
    onSuccess(token: string) {
        this.ngZone.run(() => {
            this.verifyToken(token);
            this.captchaResponse.next(token);
            this.onChange(token);
            this.onTouched(token);
            this.captchaSuccess.emit(true);
        });
    }

    /**
     * Verifies a token that is returned after a success
     *
     * @param token
     */
    verifyToken(token: string) {
        this.userService.validateCaptcha(token);
    }

    /**
     * Renders the container as a reCAPTCHA widget and returns the ID of the newly created widget.
     *
     * @param element
     * @param config
     * @returns {number}
     */
    private render(element: HTMLElement, config): number {
        return grecaptcha.render(element, config);
    }

    /**
     * Resets the reCAPTCHA widget.
     */
    reset(): void {
        if (!this.widgetId) {
            return;
        }
        grecaptcha.reset(this.widgetId);
        this.onChange(null);
    }

    /**
     * Gets the response for the reCAPTCHA widget.
     *
     * @returns {string}
     */
    getResponse(): string {
        if (!this.widgetId) {
            return grecaptcha.getResponse(this.widgetId);
        }
    }

    /**
     * Creates and Adds the Google Recaptcha script tag to the DOM
     */
    addScript() {
        const script = document.createElement("script");
        const lang = this.lang ? "&hl=" + this.lang : "";
        script.src = `https://www.google.com/recaptcha/api.js?onload=reCaptchaLoad&render=explicit${lang}`;
        script.async = true;
        script.defer = true;
        document.body.appendChild(script);
    }
}
