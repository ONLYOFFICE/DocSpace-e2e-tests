import { expect, Locator, Page } from "@playwright/test";
import {
  encryptedRoomsTexts,
  RECOVERY_PHRASE_WORDS,
} from "@/src/utils/constants/encryptedRooms";

const MODAL = "modal-dialog";
const KEY_SETUP = "key_setup_dialog";
const KEY_SETUP_STEP = "key_setup_step";
const PASSPHRASE_STRENGTH = "passphrase_strength";
const RECOVERY_WORDS = "recovery_phrase_words";
const CHECKBOX = "checkbox";
const FIELD = "field-container";
const PASSPHRASE_INPUT = "#passphrase";
const CONFIRM_PASSPHRASE_INPUT = "#confirmPassphrase";
const ENTER_PASSPHRASE_TITLE = "Enter passphrase";

// Key setup: an intro, the passphrase (step 1) and the recovery phrase (step 2)
export class KeySetupDialog {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Closed key dialogs stay in the DOM with the same testids
  private get dialog(): Locator {
    return this.page
      .getByTestId(MODAL)
      .filter({ has: this.page.getByTestId(KEY_SETUP) })
      .filter({ visible: true });
  }

  private button(name: string) {
    return this.dialog.getByRole("button", { name, exact: true });
  }

  async start() {
    await expect(this.dialog).toBeVisible();
    await this.button("Get started").click();
    await expect(this.dialog.getByTestId(KEY_SETUP_STEP)).toHaveText(
      "Step 1 of 2",
    );
  }

  async fillPassphrase(passphrase: string) {
    await this.dialog.locator(PASSPHRASE_INPUT).fill(passphrase);
    await this.dialog.locator(CONFIRM_PASSPHRASE_INPUT).fill(passphrase);
  }

  // A weak passphrase is not accepted: Continue stays disabled
  async expectPassphraseRejected() {
    await expect(this.dialog.getByTestId(PASSPHRASE_STRENGTH)).toContainText(
      "Weak",
    );
    await expect(this.button("Continue")).toBeDisabled();
  }

  async continueToRecoveryPhrase() {
    await expect(this.dialog.getByTestId(PASSPHRASE_STRENGTH)).toContainText(
      "Strong",
    );
    await this.button("Continue").click();
    await expect(this.dialog.getByTestId(KEY_SETUP_STEP)).toHaveText(
      "Step 2 of 2",
    );
  }

  // The key is created only after the user confirms the phrase is saved
  async confirmRecoveryPhraseAndCreate() {
    await expect(
      this.dialog.getByTestId(RECOVERY_WORDS).locator("li"),
    ).toHaveCount(RECOVERY_PHRASE_WORDS);
    await expect(this.button("Create key")).toBeDisabled();
    await this.dialog.getByTestId(CHECKBOX).click();
    await this.button("Create key").click();
    await expect(this.dialog).toHaveCount(0);
  }

  async createKey(passphrase: string) {
    await this.start();
    await this.fillPassphrase(passphrase);
    await this.continueToRecoveryPhrase();
    await this.confirmRecoveryPhraseAndCreate();
  }
}

// Asks for the passphrase to unlock the key: on entering an encrypted room
// after sign-in, in the editor, or from the "Your key is locked" block
export class PassphraseDialog {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private get dialog(): Locator {
    return this.page
      .getByTestId(MODAL)
      .filter({ hasText: ENTER_PASSPHRASE_TITLE })
      .filter({ visible: true });
  }

  async expectVisible() {
    await expect(this.dialog).toBeVisible();
  }

  private async submit(passphrase: string) {
    await expect(this.dialog).toBeVisible();
    await this.dialog.locator(PASSPHRASE_INPUT).fill(passphrase);
    await this.dialog.getByRole("button", { name: "Unlock" }).click();
  }

  async unlock(passphrase: string) {
    await this.submit(passphrase);
    await expect(this.dialog).toHaveCount(0);
  }

  async expectWrongPassphraseRejected(passphrase: string) {
    await this.submit(passphrase);
    // The error is also repeated in a live region for screen readers
    await expect(
      this.dialog
        .getByTestId(FIELD)
        .getByText(encryptedRoomsTexts.incorrectPassphrase),
    ).toBeVisible();
  }
}
