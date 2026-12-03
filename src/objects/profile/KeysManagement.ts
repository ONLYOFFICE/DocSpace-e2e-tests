import { expect, Page } from "@playwright/test";

const KEY_ACTIONS = "key_actions";
const KEY_LOCK_STATE = "key_lock_state";
const KEY_DETAILS = "key_details";
const FINGERPRINT_GROUP = "key_fingerprint_group";
const LOCK_NOW_LINK = "lock_now_link";
const RECOVERY_SECTION = "recovery_section";
const RESET_KEYS_BLOCK = "reset_keys_block";
// The fingerprint is shown as 8 groups of 8 hex digits
const FINGERPRINT_GROUPS = 8;

// Profile > Keys management: the user's encryption key and the lock settings
// of this browser
class KeysManagement {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async expectKeyShown(state: string) {
    await expect(this.page).toHaveURL(/\/profile\/keys-management/);
    await expect(this.page.getByTestId(KEY_LOCK_STATE)).toHaveText(state);
    const details = this.page.getByTestId(KEY_DETAILS);
    await expect(details).toContainText("Created on");
    await expect(details.getByTestId(FINGERPRINT_GROUP)).toHaveCount(
      FINGERPRINT_GROUPS,
    );
    const actions = this.page.getByTestId(KEY_ACTIONS);
    for (const label of ["Change passphrase", "Export key", "Delete key"]) {
      await expect(actions.getByLabel(label)).toBeVisible();
    }
    await expect(this.page.getByTestId(RECOVERY_SECTION)).toBeVisible();
    await expect(this.page.getByTestId(LOCK_NOW_LINK)).toBeVisible();
    await expect(this.page.getByTestId(RESET_KEYS_BLOCK)).toBeVisible();
  }
}

export default KeysManagement;
