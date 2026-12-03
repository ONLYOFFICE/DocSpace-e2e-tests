import { expect, Locator, Page } from "@playwright/test";
import BasePage from "@/src/objects/common/BasePage";
import { navItems, toastMessages } from "@/src/utils/constants/settings";
import BaseTable, { TBaseTableLocators } from "../../common/BaseTable";

class Security extends BasePage {
  table: BaseTable;
  constructor(page: Page) {
    super(page);
    this.table = new BaseTable(this.page, this.tableLocators);
  }

  get tableLocators(): TBaseTableLocators {
    return {
      tableRows: this.page.locator(".table-container_row"),
    };
  }

  get passwordStrengthInput() {
    return this.page.getByTestId("password_strength_slider");
  }
  get useCapitalLetter() {
    return this.page.getByTestId("password_strength_upper_case");
  }
  get useDigits() {
    return this.page.getByTestId("password_strength_digits");
  }
  get useSpecialCharacter() {
    return this.page.getByTestId("password_strength_special");
  }
  get saveButton() {
    return this.page.locator('[data-testid="password_strength_save"]');
  }
  get anyDomains() {
    return this.page.getByTestId("trusted_mail_any_domains");
  }
  get customDomains() {
    return this.page.getByTestId("trusted_mail_custom_domains");
  }
  get disabledDomains() {
    return this.page.getByTestId("trusted_mail_disabled");
  }
  get cancelButton() {
    return this.page.locator('[data-testid="trusted_mail_cancel_button"]');
  }
  get addDomainLink() {
    return this.page.getByText("Add trusted domain");
  }
  get trustDomainInput() {
    return this.page.locator("input.add-trusted-domain-input").last();
  }
  get deleteDomain() {
    return this.page.locator(".add-trusted-domain-delete-icon");
  }
  get deleteIp() {
    return this.page.locator(".add-allowed-ip-address-delete-icon");
  }
  get trustedDomainArea() {
    return this.page
      .getByTestId("radio-button-group")
      .filter({ has: this.page.getByTestId("trusted_mail_disabled") })
      .first();
  }
  get apiEnable() {
    return this.page.locator("#ip-security-enable");
  }
  get addIpLink() {
    return this.page.getByText("Add allowed IP address");
  }
  get ipInput() {
    return this.page.getByTestId("ip_security_ip_input");
  }
  get ipSecurityArea() {
    return this.page.getByTestId("ip_security_radio_button_group");
  }
  get ipSecurityDisabled() {
    return this.page.getByTestId("ip_security_disabled");
  }
  get ipSecurityEnabled() {
    return this.page.getByTestId("ip_security_enabled");
  }
  get numberOfAttempts() {
    return this.page.getByTestId(
      "brute_force_protection_number_attempts_input",
    );
  }
  get blickingTime() {
    return this.page.getByTestId("brute_force_protection_blocking_time_input");
  }
  get checkPeriod() {
    return this.page.getByTestId("brute_force_protection_check_period_input");
  }
  get restoreToDefaultButton() {
    return this.page.getByTestId("brute_force_protection_cancel_button");
  }
  get adminMessageEnable() {
    return this.page.getByTestId("administrator_message_enabled");
  }
  get adminMessageDisabled() {
    return this.page.getByTestId("administrator_message_disabled");
  }
  get developerToolsEnabled() {
    return this.page.getByTestId("developer_tools_access_enabled");
  }
  get developerToolsDisabled() {
    return this.page.getByTestId("developer_tools_access_disabled");
  }
  get lifetimeEnable() {
    return this.page.getByTestId("session_lifetime_enabled");
  }
  get lifetimeDisabled() {
    return this.page.getByTestId("session_lifetime_disabled");
  }
  get lifetimeInput() {
    return this.page.getByTestId("session_lifetime_input");
  }
  get passwordStrengthGuideLink() {
    return this.page.getByTestId("password_strength_learn_more");
  }
  get twoFactorAuthenticationGuideLink() {
    return this.page.getByTestId("tfa_learn_more");
  }
  get trustedDomainGuideLink() {
    return this.page.getByTestId("trusted_mail_learn_more");
  }
  get ipSecurityGuideLink() {
    return this.page.getByTestId("ip_security_learn_more");
  }
  get bruteForceGuideLink() {
    return this.page.getByTestId("brute_force_protection_learn_more");
  }
  get adminMessageGuideLink() {
    return this.page.getByTestId("administrator_message_learn_more");
  }
  get sessionLifetimeGuideLink() {
    return this.page.getByTestId("session_lifetime_learn_more");
  }

  async open() {
    await this.navigateToSettings();
    await this.article.navigate(navItems.security);
  }

  async updatePasswordStrength(value: number) {
    await this.passwordStrengthInput.focus();

    const currentValue = await this.passwordStrengthInput.evaluate(
      (slider: HTMLInputElement) => Number(slider.value),
    );
    const diff = value - currentValue;
    const key = diff > 0 ? "ArrowRight" : "ArrowLeft";
    for (let i = 0; i < Math.abs(diff); i++) {
      await this.passwordStrengthInput.press(key);
    }

    await this.useCapitalLetter.click();
    await this.useDigits.click();
    await this.useSpecialCharacter.click();
    await this.saveButton.click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async anyDomainsActivation() {
    await this.anyDomains.click();
    await this.cancelButton.click();
    await this.customDomains.click();
    await this.cancelButton.click();
    await this.anyDomains.click();
    await this.page.getByTestId("trusted_mail_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async customDomainsActivation() {
    await this.customDomains.click();
    await this.addDomainLink.click();
    await this.trustDomainInput.fill("gmail.com");
    await this.page.getByTestId("trusted_mail_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async disableDomains() {
    const deleteButtons = await this.deleteDomain.all();
    if (deleteButtons.length > 0) {
      await deleteButtons[0].click();
    }
    if (await this.trustedDomainArea.count()) {
      await this.trustedDomainArea.click();
    }
    await this.page.getByTestId("trusted_mail_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
    await this.disabledDomains.click();
    await this.page.getByTestId("trusted_mail_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async ipActivation() {
    await this.ipSecurityEnabled.click();
    await this.page.getByTestId("ip_security_cancel_button").click();
    await this.ipSecurityEnabled.click();
    await this.addIpLink.click();
    await this.ipInput.fill("155.155.155.155");
    await this.page.getByTestId("ip_security_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async ipDeactivation() {
    await this.ipSecurityDisabled.click();
    await this.page.getByTestId("ip_security_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async bruteForceActivation() {
    await this.numberOfAttempts.fill("2");
    await this.blickingTime.fill("30");
    await this.checkPeriod.fill("30");
    await this.page.getByTestId("brute_force_protection_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async adminMessageActivation() {
    await this.adminMessageEnable.click();
    await this.page.getByTestId("administrator_message_cancel_button").click();
    await this.adminMessageEnable.click();
    await this.page.getByTestId("administrator_message_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async adminMessageDeactivation() {
    await this.adminMessageDisabled.click();
    await this.page.getByTestId("administrator_message_save_button").click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async disableDeveloperTools() {
    await this.developerToolsDisabled.click();
    await this.page.getByTestId("developer_tools_access_save_button").click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  async enableDeveloperTools() {
    await this.developerToolsEnabled.click();
    await this.page.getByTestId("developer_tools_access_save_button").click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  async sessionLifetimeActivation() {
    await this.lifetimeEnable.click();
    await this.page.getByTestId("session_lifetime_cancel_button").click();
    await this.lifetimeEnable.click();
    await this.lifetimeInput.fill("60");
    await this.page.getByTestId("session_lifetime_save_button").click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  async sessionLifetimeDeactivation() {
    await this.lifetimeDisabled.click();
    await this.page.getByTestId("session_lifetime_save_button").click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  get tfaDisabled() {
    return this.page.getByTestId("tfa_radio_button_disabled");
  }

  get tfaApp() {
    return this.page.getByTestId("tfa_radio_button_app");
  }

  get tfaSaveButton() {
    return this.page.getByTestId("tfa_save_button");
  }

  get tfaCancelButton() {
    return this.page.getByTestId("tfa_cancel_button");
  }

  async enableTfa() {
    await this.tfaApp.click();
    await this.tfaSaveButton.click();
    await this.page.waitForLoadState("load");
  }

  async disableTfa() {
    await this.tfaDisabled.click();
    await this.tfaSaveButton.click();
    await this.removeToast(toastMessages.settingsUpdated);
  }

  async saveChanges() {
    await this.saveButton.first().click();
  }

  async openTab(tab: "DocSpace access" | "Login History" | "Audit Trail") {
    await this.page.getByText(tab, { exact: true }).click();
  }

  get loginHistoryDownloadReportButton() {
    return this.page.getByTestId("login_history_download_report_button");
  }

  get auditTrailDownloadReportButton() {
    return this.page.getByTestId("audit_trail_download_report_button");
  }

  // Report is generated async and opened in a new editor tab once ready -
  // wait for that tab, otherwise navigating away races the file creation
  private async downloadReport(button: Locator) {
    const editorPromise = this.page.waitForEvent("popup", { timeout: 30000 });
    await button.click();
    const editor = await editorPromise;
    await editor.waitForURL("https://*.onlyoffice.io/doceditor?*");
    await editor.close();
  }

  async clickLoginHistoryDownloadReport() {
    await this.downloadReport(this.loginHistoryDownloadReportButton);
  }

  async clickAuditTrailDownloadReport() {
    await this.downloadReport(this.auditTrailDownloadReportButton);
  }

  get inviteContactsCheckbox() {
    return this.page.getByTestId("invitation_settings_contacts_checkbox");
  }

  get inviteGuestsCheckbox() {
    return this.page.getByTestId("invitation_settings_guests_checkbox");
  }

  get invitationSettingsSaveButton() {
    return this.page.getByTestId("invitation_settings_save_button");
  }

  private async setCheckbox(checkbox: Locator, value: boolean) {
    const input = checkbox.locator("input[type='checkbox']");
    if ((await input.isChecked()) !== value) {
      await checkbox.click();
    }
  }

  async setInviteViaContacts(value: boolean) {
    await this.setCheckbox(this.inviteContactsCheckbox, value);
  }

  async setAllowInvitingGuests(value: boolean) {
    await this.setCheckbox(this.inviteGuestsCheckbox, value);
  }

  async saveInvitationSettings() {
    // Save button stays disabled when state already matches saved value;
    // skip silently so toggling to current state is a safe no-op.
    if (!(await this.invitationSettingsSaveButton.isEnabled())) {
      return;
    }
    await this.invitationSettingsSaveButton.click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  get externalSharingAllowed() {
    return this.page.getByTestId("external_sharing_allowed");
  }

  get externalSharingRestricted() {
    return this.page.getByTestId("external_sharing_restricted");
  }

  get defaultLinkTypeAnyone() {
    return this.page.getByTestId("default_link_type_anyone");
  }

  get defaultLinkTypeDocspace() {
    return this.page.getByTestId("default_link_type_docspace");
  }

  get appliesToDocumentsCheckbox() {
    return this.page.getByTestId("applies_to_documents_checkbox");
  }

  get appliesToRoomsCheckbox() {
    return this.page.getByTestId("applies_to_rooms_checkbox");
  }

  get linksBlockAccess() {
    return this.page.getByTestId("links_block_access");
  }

  get linksAllowExisting() {
    return this.page.getByTestId("links_allow_existing");
  }

  // Saved at once, without the Save button of the section
  get encryptedRoomLinksToggle() {
    return this.page.getByTestId("private_room_links_toggle");
  }

  async setEncryptedRoomLinks(enabled: boolean) {
    const toggle = this.encryptedRoomLinksToggle;
    await expect(toggle).toHaveAttribute("aria-checked", String(!enabled));
    // The container itself has no size: the label takes the click
    await toggle.locator("label").first().click();
    await expect(toggle).toHaveAttribute("aria-checked", String(enabled));
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  get accessControlSaveButton() {
    return this.page.getByTestId("access_control_save_button");
  }

  get accessControlCancelButton() {
    return this.page.getByTestId("access_control_cancel_button");
  }

  async setExternalSharing(
    value: "allowed" | "restricted",
    options?: {
      documents?: boolean;
      rooms?: boolean;
      existingLinks?: "block" | "allow";
    },
  ) {
    const radio =
      value === "allowed"
        ? this.externalSharingAllowed
        : this.externalSharingRestricted;
    await radio.click();

    // Selecting "Restricted" reveals the "Applies to:" checkboxes
    // (My documents / Rooms, both checked by default) and the radio group for
    // what happens to links created before the restriction. The latter has no
    // default selection and the Save button stays disabled until one is picked,
    // so we always choose it (defaulting to the recommended "Block access").
    if (value === "restricted") {
      if (options?.documents !== undefined) {
        await this.setCheckbox(
          this.appliesToDocumentsCheckbox,
          options.documents,
        );
      }
      if (options?.rooms !== undefined) {
        await this.setCheckbox(this.appliesToRoomsCheckbox, options.rooms);
      }
      const existingLinks = options?.existingLinks ?? "block";
      const linksRadio =
        existingLinks === "block"
          ? this.linksBlockAccess
          : this.linksAllowExisting;
      await linksRadio.click();
    }

    await this.accessControlSaveButton.click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  async setDefaultLinkType(value: "anyone" | "docspace") {
    const radio =
      value === "anyone"
        ? this.defaultLinkTypeAnyone
        : this.defaultLinkTypeDocspace;
    await radio.click();
    await this.accessControlSaveButton.click();
    await this.dismissToastSafely(toastMessages.settingsUpdated);
  }

  async expectExternalSharing(value: "allowed" | "restricted") {
    const radio =
      value === "allowed"
        ? this.externalSharingAllowed
        : this.externalSharingRestricted;
    await expect(radio.locator("input")).toBeChecked();
  }

  async expectAppliesTo(options: { documents: boolean; rooms: boolean }) {
    await expect(
      this.appliesToDocumentsCheckbox.locator("input[type='checkbox']"),
    ).toBeChecked({ checked: options.documents });
    await expect(
      this.appliesToRoomsCheckbox.locator("input[type='checkbox']"),
    ).toBeChecked({ checked: options.rooms });
  }

  async expectExistingLinksChoice(value: "block" | "allow") {
    const radio =
      value === "block" ? this.linksBlockAccess : this.linksAllowExisting;
    await expect(radio.locator("input")).toBeChecked();
  }

  async expectDefaultLinkType(value: "anyone" | "docspace") {
    const radio =
      value === "anyone"
        ? this.defaultLinkTypeAnyone
        : this.defaultLinkTypeDocspace;
    await expect(radio.locator("input")).toBeChecked();
  }

  async expectRestrictionOptionsVisible() {
    await expect(this.appliesToDocumentsCheckbox).toBeVisible();
    await expect(this.appliesToRoomsCheckbox).toBeVisible();
    await expect(this.linksBlockAccess).toBeVisible();
    await expect(this.linksAllowExisting).toBeVisible();
  }

  async expectRestrictionOptionsHidden() {
    await expect(this.appliesToDocumentsCheckbox).toBeHidden();
    await expect(this.appliesToRoomsCheckbox).toBeHidden();
    await expect(this.linksBlockAccess).toBeHidden();
  }
}

export default Security;
