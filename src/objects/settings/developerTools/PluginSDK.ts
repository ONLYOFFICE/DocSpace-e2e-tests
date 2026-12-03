import { expect, Locator, Page } from "@playwright/test";
import BaseDevTools from "./BaseDevTools";
import config from "@/config";
import { toastMessages } from "@/src/utils/constants/settings";

const UPLOAD_PLUGIN_BUTTON = "upload_plugin_button";
const UPLOAD_DIALOG = "plugin-upload-dialog";
const UPLOAD_ACCESS_WORKSPACE = "plugin_upload_access_workspace";
const UPLOAD_CONFIRM_BUTTON = "plugin_upload_confirm_button";
const TOGGLE_BUTTON = "enable_plugin_toggle_button";
const TOGGLE_DIALOG = "plugin-toggle-dialog";
const CONFIRM_TOGGLE_BUTTON = "confirm_toggle_plugin_button";
const CONTEXT_MENU_BUTTON = "context-menu-button";
const MENU_INFO = "plugin-info";
const MENU_SETTINGS = "plugin-settings";
const INFO_DIALOG = "plugin-info-dialog";
const INFO_REPO_BUTTON = "plugin_info_go_to_repo_button";
const SETTINGS_DIALOG = "settings-plugin-dialog";
const SETTINGS_SAVE_BUTTON = "settings_plugin_save_button";
const ACCESS_SAVED_TOAST = "Access to Deals saved";

// Developer Tools > Plugin SDK: the table of the workspace plugins, where
// they are uploaded, switched on and off and configured
class PluginSDK extends BaseDevTools {
  constructor(page: Page) {
    super(page);
  }

  get readInstructionsButton(): Locator {
    return this.page.getByRole("link", { name: "Read instructions" });
  }

  pluginRow(name: string): Locator {
    return this.page.getByTestId(`plugin_${name}`);
  }

  private get infoDialog(): Locator {
    return this.page.getByTestId(INFO_DIALOG).getByTestId("modal-dialog");
  }

  private get settingsDialog(): Locator {
    return this.page.getByTestId(SETTINGS_DIALOG).getByTestId("modal-dialog");
  }

  async open() {
    await this.openDevTools();
    await this.navigateToSection("plugin-sdk");
  }

  async checkPluginsLoaded() {
    await expect(
      this.page.locator('[data-testid^="plugin_"]').first(),
    ).toBeVisible();
  }

  // A workspace plugin is switched only after the confirmation dialog
  private async togglePlugin(name: string, toast: string) {
    const toggle = this.pluginRow(name).getByTestId(TOGGLE_BUTTON);
    await expect(toggle).toBeVisible();
    await toggle.click();
    const dialog = this.page.getByTestId(TOGGLE_DIALOG);
    await dialog.getByTestId(CONFIRM_TOGGLE_BUTTON).click();
    await this.dismissToastSafely(toast);
  }

  async enablePlugin(name: string) {
    await this.togglePlugin(name, toastMessages.pluginEnabled);
  }

  async disablePlugin(name: string) {
    await this.togglePlugin(name, toastMessages.pluginDisabled);
  }

  private async openRowMenuItem(name: string, item: string) {
    await this.pluginRow(name).getByTestId(CONTEXT_MENU_BUTTON).first().click();
    await this.page.getByTestId(item).click();
  }

  async openPluginInfo(name: string) {
    await this.openRowMenuItem(name, MENU_INFO);
    await expect(this.infoDialog).toBeVisible();
  }

  // Go to repository in the Info panel opens the plugin homepage
  async openRepositoryFromInfo() {
    const popup = this.page.waitForEvent("popup", { timeout: 30000 });
    await this.infoDialog.getByTestId(INFO_REPO_BUTTON).click();
    return popup;
  }

  async closePluginInfo() {
    await this.page.keyboard.press("Escape");
    await expect(this.infoDialog).toBeHidden();
  }

  async openPluginSettings(name: string) {
    await this.openRowMenuItem(name, MENU_SETTINGS);
    await expect(this.settingsDialog).toBeVisible();
  }

  async closePluginSettings() {
    await this.page.keyboard.press("Escape");
    await expect(this.settingsDialog).toBeHidden();
  }

  async changeDrawIoSettings() {
    const dialog = this.settingsDialog;
    await dialog.getByTestId("combobox").locator("div").first().click();
    await this.page
      .locator("div")
      .filter({ hasText: /^English$/ })
      .click();
    await dialog.getByTestId("toggle-button").first().click();
    await dialog.getByTestId("toggle-button").nth(1).click();
    await dialog.getByTestId(SETTINGS_SAVE_BUTTON).click();
  }

  private async fillToken(token: string | undefined, what: string) {
    if (!token) {
      throw new Error(`${what} key is not defined`);
    }
    await this.settingsDialog.getByTestId("text-input").fill(token);
    await this.settingsDialog.getByTestId(SETTINGS_SAVE_BUTTON).click();
    await this.removeToast(toastMessages.tokenSaved);
  }

  async fillSpeechToTextToken() {
    await this.fillToken(config.SPEECH_TO_TEXT_KEY, "Speech to text");
  }

  async fillPdfConverterToken() {
    await this.fillToken(config.PDF_CONVERTER_KEY, "Pdf converter");
  }

  async uploadPlugin(filePath: string) {
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent("filechooser"),
      this.page.getByTestId(UPLOAD_PLUGIN_BUTTON).click(),
    ]);
    await fileChooser.setFiles(filePath);

    // With personal plugins on, an admin picks who can use the plugin
    const dialog = this.page.getByTestId(UPLOAD_DIALOG);
    await dialog.getByTestId(UPLOAD_ACCESS_WORKSPACE).click();
    await dialog.getByTestId(UPLOAD_CONFIRM_BUTTON).click();
  }

  async uploadPluginAndWait(filePath: string) {
    await this.uploadPlugin(filePath);
    await this.dismissToastSafely(toastMessages.pluginLoaded);
  }

  // The workspace-app sample's own settings: "Restrict access" with lists of
  // groups and people picked in the standard selector
  async restrictPluginAccess(access: { groups: string[]; people: string[] }) {
    const dialog = this.settingsDialog;
    await dialog.getByTestId("toggle-button-container").first().click();
    await expect(dialog.getByText("No one is listed")).toBeVisible();

    const pick = async (addLabel: string, names: string[]) => {
      if (!names.length) return;
      await dialog.getByRole("button", { name: addLabel }).click();
      for (const name of names) {
        await this.page
          .locator(`.selector-item_label[aria-label="${name}"]`)
          .click();
      }
      await this.page
        .getByRole("button", { name: `Add (${names.length})`, exact: true })
        .click();
      for (const name of names) {
        await expect(dialog.getByText(name, { exact: true })).toBeVisible();
      }
    };
    await pick("Add groups", access.groups);
    await pick("Add people", access.people);

    // A successful save closes the dialog
    await dialog.getByRole("button", { name: "Save" }).click();
    await this.dismissToastSafely(ACCESS_SAVED_TOAST);
    await expect(dialog).toBeHidden();
  }
}

export default PluginSDK;
