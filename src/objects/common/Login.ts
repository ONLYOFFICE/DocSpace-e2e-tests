import { Page, Locator, expect } from "@playwright/test";
import BasePage from "./BasePage";
import config, { getPortalUrl } from "../../../config";
import { toastMessages } from "@/src/utils/constants/settings";

const EMAIL_FIELD_CONTAINER = "email_field";
const PASSWORD_FIELD_CONTAINER = '[data-testid="password_field_container"]';
const REQUIRED_FIELD_ERROR = "Required field";
const INCORRECT_EMAIL_ERROR = "Incorrect email";
const AUTH_FAILED_ERROR = "User authentication failed";
const REQUIRED_FIELD_ERROR_DE = "Pflichtfeld";
const INCORRECT_EMAIL_ERROR_DE = "Ungültige E-Mail-Adresse";
const AUTH_FAILED_ERROR_DE = "Benutzerauthentifizierung fehlgeschlagen";
const USER_DISABLED_ERROR = "User disabled";
const SOCIAL_PANEL_CLOSE_BUTTON = "aside_header_close_icon_button";
const GOOGLE_SOCIAL_BUTTON = '[data-test-id="google-social-button"]';
const LINKEDIN_SOCIAL_BUTTON = '[data-test-id="linkedin-button-wrapper"]';
const ZOOM_SOCIAL_BUTTON = "more-login-provider-item-zoom";
const TWITTER_SOCIAL_BUTTON = "more-login-provider-item-twitter";
const APPLE_SOCIAL_BUTTON = "more-login-provider-item-apple";
const WEIXIN_SOCIAL_BUTTON = "more-login-provider-item-weixin";

const REMEMBER_ME_CHECKBOX = "#login_remember";
const FORGOT_PASSWORD_SEND_BUTTON = "forgot_password_send_button";
const FORGOT_PASSWORD_EMAIL_FIELD = "email_input_field";
const FORGOT_PASSWORD_EMAIL_INPUT = "email-input";
const FORGOT_PASSWORD_MODAL_TITLE = "Password recovery";
const CAPTCHA_REQUIRED_ERROR = "Confirm that you are not a robot";
const SOCIAL_PROVIDERS = ["Google", "Zoom", "LinkedIn", "X", "Apple", "WeChat"];
const HCAPTCHA_IFRAME =
  'iframe[title="Widget containing checkbox for hCaptcha security challenge"]';
const HCAPTCHA_CHECKBOX = "#anchor-tc";
const PASSWORD_EYE_ICON = '[class*="password_eye"]';
const LOGO_LIGHT_ALT = "greeting-logo";
const REGISTER_LINK = "#login_register";
const REGISTRATION_EMAIL_INPUT = "#registration-modal_email";
const REGISTRATION_SEND_BUTTON = "#registration-modal_send";
const AUTH_REQUEST_URL = "api/2.0/authentication";
const LOGIN_URL_PATTERN = /\/login/;
const ARTICLE_CONTAINER = "#article-container";

export class Login extends BasePage {
  portalDomain: string;

  emailInput: Locator;
  passwordInput: Locator;
  loginButton: Locator;
  emailFieldError: Locator;
  emailFormatError: Locator;
  passwordFieldError: Locator;
  authFailedError: Locator;
  emailFormatErrorDe: Locator;
  passwordFieldErrorDe: Locator;
  authFailedErrorDe: Locator;
  userDisabledError: Locator;
  rememberMeCheckbox: Locator;
  googleSocialButton: Locator;
  linkedInSocialButton: Locator;
  zoomSocialButton: Locator;
  twitterSocialButton: Locator;
  appleSocialButton: Locator;
  weixinSocialButton: Locator;
  captchaCheckbox: Locator;
  passwordEyeIcon: Locator;
  logoLight: Locator;
  socialButton: Locator;
  socialPanelCloseButton: Locator;
  forgotPasswordLink: Locator;
  forgotPasswordModalTitle: Locator;
  forgotPasswordEmailInput: Locator;
  forgotPasswordEmailError: Locator;
  forgotPasswordSendButton: Locator;
  captchaRequiredError: Locator;
  languageCombobox: Locator;

  constructor(page: Page, portalDomain: string) {
    super(page);
    this.portalDomain = portalDomain;
    this.emailInput = page.locator("#login_username");
    this.passwordInput = page.locator("#login_password");
    this.loginButton = page.locator("#login_submit");
    this.emailFieldError = page
      .getByTestId(EMAIL_FIELD_CONTAINER)
      .getByText(REQUIRED_FIELD_ERROR);
    this.emailFormatError = page
      .getByTestId(EMAIL_FIELD_CONTAINER)
      .getByText(INCORRECT_EMAIL_ERROR);
    this.passwordFieldError = page
      .locator(PASSWORD_FIELD_CONTAINER)
      .getByText(REQUIRED_FIELD_ERROR);
    this.authFailedError = page.getByText(AUTH_FAILED_ERROR);
    this.emailFormatErrorDe = page
      .getByTestId(EMAIL_FIELD_CONTAINER)
      .getByText(INCORRECT_EMAIL_ERROR_DE);
    this.passwordFieldErrorDe = page
      .locator(PASSWORD_FIELD_CONTAINER)
      .getByText(REQUIRED_FIELD_ERROR_DE);
    this.authFailedErrorDe = page.getByText(AUTH_FAILED_ERROR_DE);
    this.userDisabledError = page.getByText(USER_DISABLED_ERROR);
    this.rememberMeCheckbox = page.locator(REMEMBER_ME_CHECKBOX);
    this.googleSocialButton = page.locator(GOOGLE_SOCIAL_BUTTON);
    this.linkedInSocialButton = page.locator(LINKEDIN_SOCIAL_BUTTON);
    this.zoomSocialButton = page.getByTestId(ZOOM_SOCIAL_BUTTON);
    this.twitterSocialButton = page.getByTestId(TWITTER_SOCIAL_BUTTON);
    this.appleSocialButton = page.getByTestId(APPLE_SOCIAL_BUTTON);
    this.weixinSocialButton = page.getByTestId(WEIXIN_SOCIAL_BUTTON);
    this.captchaCheckbox = page
      .frameLocator(HCAPTCHA_IFRAME)
      .locator(HCAPTCHA_CHECKBOX);
    this.passwordEyeIcon = page
      .locator(PASSWORD_FIELD_CONTAINER)
      .locator(PASSWORD_EYE_ICON);
    this.logoLight = page.getByRole("img", { name: LOGO_LIGHT_ALT });
    this.socialButton = page.getByTestId("social-button");
    this.socialPanelCloseButton = page.getByTestId(SOCIAL_PANEL_CLOSE_BUTTON);
    this.forgotPasswordLink = page.getByText("Forgot your password?");
    this.forgotPasswordModalTitle = page.getByText(
      FORGOT_PASSWORD_MODAL_TITLE,
      {
        exact: true,
      },
    );
    this.forgotPasswordEmailInput = page
      .getByTestId(FORGOT_PASSWORD_EMAIL_FIELD)
      .getByTestId(FORGOT_PASSWORD_EMAIL_INPUT);
    this.forgotPasswordEmailError = page
      .getByTestId(FORGOT_PASSWORD_EMAIL_FIELD)
      .getByText(REQUIRED_FIELD_ERROR);
    this.forgotPasswordSendButton = page.getByTestId(
      FORGOT_PASSWORD_SEND_BUTTON,
    );
    this.captchaRequiredError = page.getByText(CAPTCHA_REQUIRED_ERROR);
    this.languageCombobox = page
      .getByTestId("scroll-body")
      .getByTestId("language-combobox");
  }

  async activateEmailByLink(confirmLink: string) {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (resp) =>
          resp.request().method() === "PUT" &&
          resp.url().includes("/api/2.0/people/activationstatus/"),
      ),
      this.page.goto(confirmLink, { waitUntil: "load" }),
    ]);
    expect(response.ok()).toBeTruthy();
  }

  async openLoginPage() {
    await this.page.goto(`${getPortalUrl(this.portalDomain)}/login`, {
      waitUntil: "load",
    });
    await expect(this.emailInput).toBeVisible();
  }

  get registerLink() {
    return this.page.locator(REGISTER_LINK);
  }

  get registrationEmailInput() {
    return this.page.locator(REGISTRATION_EMAIL_INPUT);
  }

  get registrationSendButton() {
    return this.page.locator(REGISTRATION_SEND_BUTTON);
  }

  async requestSelfRegistration(email: string) {
    await this.registerLink.click();
    await expect(this.registrationEmailInput).toBeVisible();
    await this.registrationEmailInput.fill(email);
    await this.registrationSendButton.click();
  }

  async expectSelfRegistrationBlocked() {
    await this.checkToastMessage(toastMessages.registrationBlocked);
  }

  async expectSelfRegistrationSent() {
    await this.checkToastMessage(toastMessages.registrationSent);
  }

  async checkLanguageComboboxVisible() {
    await expect(this.languageCombobox).toBeVisible();
  }

  async checkLanguageComboboxText(text: string) {
    await expect(this.languageCombobox).toContainText(text);
  }

  async clickLanguageCombobox() {
    await expect(this.languageCombobox).toBeVisible();
    await this.languageCombobox.click();
  }

  async checkLanguageDropdownVisible() {
    const listbox = this.page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    await expect(listbox).toHaveCSS("height", "300px");
    await expect(listbox).toHaveCSS("--manual-width", "280px");
  }

  async selectLanguage(code: string) {
    await this.page
      .getByRole("listbox")
      .getByTestId(`drop_down_item_${code}`)
      .click();
  }

  async openSocialPanel(index = 3) {
    await this.socialButton.nth(index).click();
  }

  async closeSocialPanel() {
    await this.socialPanelCloseButton.click();
  }

  async checkSocialPanelProviders() {
    for (const provider of SOCIAL_PROVIDERS) {
      await expect(this.page.getByText(provider)).toBeVisible();
    }
  }

  async loginToPortal(options?: { dismissTour?: boolean }) {
    await expect(async () => {
      await this.page.goto(`${getPortalUrl(this.portalDomain)}`, {
        waitUntil: "load",
      });
    }).toPass({ timeout: 30000 });

    await expect(async () => {
      await this.emailInput.fill(config.DOCSPACE_OWNER_EMAIL);
      await this.passwordInput.fill(config.DOCSPACE_OWNER_PASSWORD);

      await Promise.all([
        this.page.waitForRequest(
          (request) => {
            return (
              request.url().includes("api/2.0/authentication") &&
              request.method() === "POST"
            );
          },
          { timeout: 4000 },
        ),
        this.loginButton.click(),
      ]);
    }).toPass();

    // Re-login after logout from My Documents lands back on rooms/personal.
    await this.page.waitForURL(
      /.*(dashboard|rooms\/shared\/filter|rooms\/personal).*/,
      { waitUntil: "load" },
    );
    await this.page.waitForTimeout(3000);

    if (options?.dismissTour ?? true) {
      await this.dismissWelcomeTour();
    }
  }

  async loginWithCredentials(email: string, password: string) {
    await expect(async () => {
      await this.page.goto(`${getPortalUrl(this.portalDomain)}`, {
        waitUntil: "load",
      });
    }).toPass({ timeout: 30000 });

    await expect(async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);

      await Promise.all([
        this.page.waitForRequest(
          (request) => {
            return (
              request.url().includes("api/2.0/authentication") &&
              request.method() === "POST"
            );
          },
          { timeout: 4000 },
        ),
        this.loginButton.click(),
      ]);
    }).toPass();

    await this.page.waitForURL(/.*(dashboard|rooms\/shared\/filter).*/, {
      waitUntil: "load",
    });
    await this.page.waitForTimeout(3000);
    await this.dismissWelcomeTour();
  }

  async resetPassword(email: string) {
    await this.forgotPasswordLink.click();
    await this.forgotPasswordEmailInput.waitFor({ state: "visible" });
    await this.forgotPasswordEmailInput.fill(email);
    if (await this.isCaptchaVisible()) {
      await this.captchaCheckbox.click();
    }
    await this.forgotPasswordSendButton.click();
  }
  async isCaptchaVisible(timeout = 3000): Promise<boolean> {
    try {
      await this.captchaCheckbox.waitFor({ state: "visible", timeout });
      return true;
    } catch {
      return false;
    }
  }

  async loginButtonVisible() {
    await expect(this.loginButton).toBeVisible();
  }

  // Submits the login form on the current page without navigating first,
  // so the redirect target (referenceUrl, other-tab state) is preserved
  async submitCredentials(
    email = config.DOCSPACE_OWNER_EMAIL,
    password = config.DOCSPACE_OWNER_PASSWORD,
  ) {
    await expect(this.emailInput).toBeVisible();
    await expect(async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);

      await Promise.all([
        this.page.waitForRequest(
          (request) =>
            request.url().includes(AUTH_REQUEST_URL) &&
            request.method() === "POST",
          { timeout: 4000 },
        ),
        this.loginButton.click(),
      ]);
    }).toPass();
    await expect(this.page).not.toHaveURL(LOGIN_URL_PATTERN, {
      timeout: 15000,
    });
  }

  async expectLoginPageShown() {
    await expect(this.page).toHaveURL(LOGIN_URL_PATTERN, { timeout: 15000 });
    await expect(this.emailInput).toBeVisible();
  }

  async expectPortalOpened() {
    await expect(this.page).not.toHaveURL(LOGIN_URL_PATTERN, {
      timeout: 15000,
    });
    await expect(this.page.locator(ARTICLE_CONTAINER)).toBeVisible({
      timeout: 15000,
    });
  }

  // Makes the tab active. Headless browsers keep every tab "visible", so
  // bringToFront alone does not notify the app - fire visibilitychange
  // manually. Only one event: firing focus as well starts the redirect twice
  async focusTab() {
    await this.page.bringToFront();
    await this.page.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  }

  // The fixture page comes from browser.newPage(), whose context forbids
  // context().newPage(), so the tab is opened from the page itself. The target
  // path is opened directly: a goto right after window.open races with the
  // app's own start-page redirect and fails with NS_BINDING_ABORTED
  async openPortalInNewTab(path: string): Promise<Page> {
    const targetUrl = `${getPortalUrl(this.portalDomain)}${path}`;
    const [newPage] = await Promise.all([
      this.page.context().waitForEvent("page"),
      this.page.evaluate((url) => globalThis.open(url, "_blank"), targetUrl),
    ]);
    await newPage.waitForLoadState("load");
    await expect(newPage).toHaveURL(new RegExp(path), { timeout: 15000 });
    await expect(newPage.locator(ARTICLE_CONTAINER)).toBeVisible({
      timeout: 15000,
    });
    return newPage;
  }

  // Simulates an expired session: auth cookies are gone, the page stays open
  async expireSession() {
    await this.page.context().clearCookies();
  }

  async openLoginPageWithReferenceUrl(referenceUrl: string) {
    await this.page.goto(
      `${getPortalUrl(this.portalDomain)}/login?referenceUrl=${encodeURIComponent(referenceUrl)}`,
      { waitUntil: "load" },
    );
    await expect(this.emailInput).toBeVisible();
  }

  async logout() {
    const optionsButton = this.page.getByTestId("profile_user_icon_button");
    await optionsButton.waitFor({ state: "visible", timeout: 10000 });
    await optionsButton.click();
    await this.page.getByTestId("user-menu-logout").click();
    await this.emailInput.waitFor({ state: "visible", timeout: 15000 });
  }
}

export default Login;
