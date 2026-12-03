import { expect, Locator, Page } from "@playwright/test";

const PAGE = "private_link_page";
const FILE_ROW = '[data-testid^="private_link_file_"]';
const DOWNLOAD_BUTTON = '[data-testid^="private_link_download_"]';
const PASSWORD_INPUT = "#private-link-password";
const OPEN_BUTTON = "private_link_open";
const INCOMPLETE_LINK = "The link was copied incompletely";
const INCORRECT_PASSWORD = "Incorrect password";
const PASSWORD_REQUIRED = "Password required";
const LINK_REVOKED = "Link no longer available";

// What a visitor without an account sees by an external link to an item of
// an encrypted room: the browser decrypts it with the key after # in the link
class EncryptedLinkPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private file(name: string): Locator {
    return this.page.locator(FILE_ROW).filter({ hasText: name });
  }

  async open(link: string) {
    await this.page.goto(link, { waitUntil: "load" });
    await expect(this.page.getByTestId(PAGE)).toBeVisible();
  }

  async expectIncompleteLink() {
    await expect(
      this.page.getByRole("heading", { name: INCOMPLETE_LINK }),
    ).toBeVisible();
    await expect(this.page.locator(FILE_ROW)).toHaveCount(0);
  }

  // The page reads the link again right after the form is shown and draws
  // the form anew, which clears what was typed before
  async enterPassword(password: string) {
    await expect(this.page.getByText(PASSWORD_REQUIRED)).toBeVisible();
    await this.page.waitForLoadState("networkidle");
    const input = this.page.locator(PASSWORD_INPUT);
    await input.fill(password);
    await expect(input).toHaveValue(password);
    await this.page.getByTestId(OPEN_BUTTON).click();
  }

  async expectIncorrectPassword() {
    await expect(this.page.getByText(INCORRECT_PASSWORD).first()).toBeVisible();
    await expect(this.page.locator(FILE_ROW)).toHaveCount(0);
  }

  async expectFile(name: string) {
    await expect(this.file(name)).toBeVisible();
  }

  async expectFolderTitle(name: string) {
    await expect(
      this.page.getByTestId(PAGE).getByText(name, { exact: true }),
    ).toBeVisible();
  }

  async expectOnlyFiles(names: string[]) {
    await expect(this.page.locator(FILE_ROW)).toHaveCount(names.length);
    for (const name of names) {
      await this.expectFile(name);
    }
  }

  async expectSecretNotStored(secret: string) {
    const stored = await this.page.evaluate(
      (value) =>
        [
          JSON.stringify(globalThis.localStorage),
          JSON.stringify(globalThis.sessionStorage),
          document.cookie,
        ].some((store) => store.includes(value)),
      secret,
    );
    expect(stored).toBe(false);
  }

  async expectRevoked() {
    await expect(
      this.page.getByRole("heading", { name: LINK_REVOKED }),
    ).toBeVisible();
    await expect(this.page.locator(FILE_ROW)).toHaveCount(0);
  }

  async download(name: string) {
    const [download] = await Promise.all([
      this.page.waitForEvent("download", { timeout: 30000 }),
      this.file(name).locator(DOWNLOAD_BUTTON).click(),
    ]);
    return download;
  }
}

export default EncryptedLinkPage;
