import { expect, Locator, Page } from "@playwright/test";
import { getPortalUrl } from "@/config";
import BasePage from "../common/BasePage";
import BaseNavigation from "../common/BaseNavigation";
import DocumentEditor from "../files/DocumentEditor";
import SpreadsheetEditor from "../files/SpreadsheetEditor";
import PresentationEditor from "../files/PresentationEditor";
import PdfFormEditor from "../files/PdfFormEditor";
import RoomsInviteDialog from "./RoomsInviteDialog";
import { KeySetupDialog, PassphraseDialog } from "./EncryptionKeyDialogs";
import { apps, encryptedRoomsSubItems } from "@/src/utils/constants/navigation";
import {
  getLinkFromClipboard,
  setupClipboardPermissions,
} from "@/src/utils/helpers/linkTest";
import {
  encryptedRoomsTexts,
  encryptedRoomsToasts,
} from "@/src/utils/constants/encryptedRooms";

const EMPTY_VIEW = "empty-view";
const EMPTY_VIEW_BODY = "empty-view-body";
const CREATE_KEY_BUTTON = "Create encryption key";
const CREATE_ROOM_ACTION = "Create encrypted room";
const UPLOAD_ACTION = "Upload from device";
const NEW_ROOM_BUTTON =
  '[data-testid="icon-button"][aria-label="New encrypted room"]';
const ROOM_NAME_INPUT = "create_edit_room_input";
const ROOM_SAVE_BUTTON = "create_room_dialog_save";
const ROW = '[data-testid^="table-row-"]';
const ROW_LINK = "link";
const ROW_MENU_BUTTON = "context-menu-button";
// The lock badge of an encrypted file: an inline svg titled "Encrypted file"
const ENCRYPTED_FILE_ICON = 'svg[data-src*="security.private"]';
const DOWNLOAD_OPTION = "option_download";
const DOWNLOAD_DECRYPTED = "download-original";
const DOWNLOAD_ENCRYPTED = "download-encrypted";
const KEY_STATE_INDICATOR = "key_state_indicator";
const LOCK_NOW = "key_state_lock_now";
const KEYS_MANAGEMENT_LINK = "key_state_keys_management_link";
const LOCKED_BLOCK = "private_room_locked_block";
const LOCKED_BLOCK_UNLOCK = "private_room_locked_block_unlock";
// The info panel has a button with the same label
const FOLDER_ACTIONS = "#header_optional-button";
const INVITE_OPTION = "option_invite-users-to-room";
const ROOM_LINK_OPTION = "option_copy-external-link";
const INVITE_SEND_BUTTON = "invite_panel_send_button";
const INVITE_NOT_INVITED = "invite_panel_not_invited";
const SELECTOR_ITEM = '[data-testid^="selector-item-"]';
const SELECTOR_ITEM_MARK = '[data-testid$="-mark"]';
const FILE_ACCESS_URL = /\/api\/2\.0\/files\/\d+\/access/;
const CREATE_FILE_ACTION = "Create a new file";
const SEARCH_INPUT = "filter_search_input";

const MODAL = "modal-dialog";
const SHARE_OPTION = "option_share";
const COPY_SHARED_LINK = "option_copy-shared-link";
const LINK_PASSWORD_TOGGLE = "edit_link_panel_password_toggle";
const LINK_PASSWORD_INPUT = "#conversion-password";
const LINK_GENERATE_PASSWORD = "edit_link_panel_generate_password_button";
const LINK_SAVE_BUTTON = "edit_link_panel_save_button";
const MANAGE_LINKS = "option_manage-links";
const INFO_PANEL_LINK_ITEM = '[data-testid^="info_panel_members_list_item_"]';
const LINK_ACTIONS = "Show link actions";
const REVOKE_LINK = "delete-link-key_item";
const REVOKE_SUBMIT = "revoke_private_link_dialog_submit";

// The file types an encrypted room creates, by the testids of the New menu
const EDITORS = {
  document: DocumentEditor,
  spreadsheet: SpreadsheetEditor,
  presentation: PresentationEditor,
  "pdf-form": PdfFormEditor,
} as const;

export type TEncryptedFileType = keyof typeof EDITORS;
type TNewItemType = TEncryptedFileType | "folder";

// Encrypted rooms: a section of its own in the sidebar (/private), where the
// files are encrypted in the browser with the user's key
class EncryptedRooms extends BasePage {
  private portalDomain: string;

  readonly keySetup: KeySetupDialog;
  readonly passphraseDialog: PassphraseDialog;
  readonly inviteDialog: RoomsInviteDialog;
  private navigation: BaseNavigation;

  constructor(page: Page, portalDomain: string) {
    super(page);
    this.portalDomain = portalDomain;
    this.keySetup = new KeySetupDialog(page);
    this.passphraseDialog = new PassphraseDialog(page);
    this.inviteDialog = new RoomsInviteDialog(page);
    this.navigation = new BaseNavigation(page, {});
  }

  private get emptyView(): Locator {
    return this.page.getByTestId(EMPTY_VIEW);
  }

  private get keyIndicator(): Locator {
    return this.page.getByTestId(KEY_STATE_INDICATOR);
  }

  private row(name: string): Locator {
    return this.page.locator(ROW).filter({
      has: this.page.getByTestId(ROW_LINK).getByText(name, { exact: true }),
    });
  }

  async open() {
    await this.page.goto(`${getPortalUrl(this.portalDomain)}/private/filter`, {
      waitUntil: "load",
    });
    await expect(this.page).toHaveURL(/\/private\/filter/);
  }

  async openFromSidebar() {
    await this.sidebar.navigate(apps.encryptedRooms);
    await expect(this.page).toHaveURL(/\/private\/filter/);
  }

  async expectSidebarSection() {
    await this.sidebar.expandApp(apps.encryptedRooms);
    await expect(
      this.sidebar.subItemButton(
        apps.encryptedRooms,
        encryptedRoomsSubItems.archive,
      ),
    ).toBeVisible();
  }

  async expectNoKeyView() {
    await expect(
      this.emptyView.getByText(encryptedRoomsTexts.noKeyTitle),
    ).toBeVisible();
    await expect(
      this.emptyView.getByRole("button", { name: CREATE_KEY_BUTTON }),
    ).toBeVisible();
  }

  async expectNoRoomsView() {
    await expect(
      this.emptyView.getByText(encryptedRoomsTexts.noRoomsTitle),
    ).toBeVisible();
    await expect(
      this.emptyView.getByText(CREATE_ROOM_ACTION, { exact: true }),
    ).toBeVisible();
  }

  // Users and guests can neither create rooms nor are offered key setup here
  async expectInvitedOnlyView() {
    await expect(
      this.emptyView.getByText(encryptedRoomsTexts.invitedOnly),
    ).toBeVisible();
    await expect(
      this.emptyView.getByRole("button", { name: CREATE_KEY_BUTTON }),
    ).toHaveCount(0);
    await expect(this.page.locator(NEW_ROOM_BUTTON)).toHaveCount(0);
  }

  async startKeySetup() {
    await this.emptyView
      .getByRole("button", { name: CREATE_KEY_BUTTON })
      .click();
  }

  async createKey(passphrase: string) {
    await this.startKeySetup();
    await this.keySetup.createKey(passphrase);
    await this.dismissToastSafely(encryptedRoomsToasts.keyCreated);
  }

  // The create dialog opens on the encrypted type right away
  async createRoom(name: string) {
    await this.emptyView
      .getByTestId(EMPTY_VIEW_BODY)
      .getByText(CREATE_ROOM_ACTION, { exact: true })
      .click();
    await expect(
      this.page.getByText(encryptedRoomsTexts.roomType, { exact: true }),
    ).toBeVisible();
    await this.page.getByTestId(ROOM_NAME_INPUT).fill(name);
    await this.page.getByTestId(ROOM_SAVE_BUTTON).click();
    await expect(this.page).toHaveURL(/\/private\/\d+\/filter/);
    await expect(
      this.page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }

  async expectRoomListed(name: string) {
    await expect(this.row(name)).toBeVisible();
  }

  async openRoom(name: string) {
    await this.row(name).getByTestId(ROW_LINK).click();
    await expect(this.page).toHaveURL(/\/private\/\d+\/filter/);
  }

  async uploadToEmptyRoom(filePath: string | string[]) {
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent("filechooser"),
      this.emptyView
        .getByTestId(EMPTY_VIEW_BODY)
        .getByText(UPLOAD_ACTION, { exact: true })
        .click(),
    ]);
    await fileChooser.setFiles(filePath);
  }

  private async fillNewItemName(type: TNewItemType, name: string) {
    const prefix = `new_${type.replace("-", "_")}`;
    await this.page.getByTestId(`${prefix}_text_input`).fill(name);
    return this.page.getByTestId(`${prefix}_save_button`);
  }

  // A new file opens in the editor in a new tab, which asks for the
  // passphrase again
  private async createFileAndOpen(
    type: TEncryptedFileType,
    name: string,
    passphrase: string,
  ) {
    const saveButton = await this.fillNewItemName(type, name);
    const [editorPage] = await Promise.all([
      this.page.context().waitForEvent("page", { timeout: 30000 }),
      saveButton.click(),
    ]);
    await new PassphraseDialog(editorPage).unlock(passphrase);
    const editor = new EDITORS[type](editorPage);
    await editor.waitForLoad();
    return editor;
  }

  // In an empty room the file is created from the empty view
  async createFirstFile(
    type: TEncryptedFileType,
    name: string,
    passphrase: string,
  ) {
    await this.emptyView
      .getByTestId(EMPTY_VIEW_BODY)
      .getByText(CREATE_FILE_ACTION, { exact: true })
      .click();
    await this.page.getByTestId(`create-${type}`).click();
    return this.createFileAndOpen(type, name, passphrase);
  }

  private async openNewMenu(type: TNewItemType) {
    await this.page.getByRole("button", { name: "New", exact: true }).click();
    await this.page.getByTestId(`new-${type}`).click();
  }

  async createFile(type: TEncryptedFileType, name: string, passphrase: string) {
    await this.openNewMenu(type);
    return this.createFileAndOpen(type, name, passphrase);
  }

  async createFolder(name: string) {
    await this.openNewMenu("folder");
    await (await this.fillNewItemName("folder", name)).click();
    await expect(this.row(name)).toBeVisible();
  }

  async openFolder(name: string) {
    await this.row(name).getByTestId(ROW_LINK).click();
    await expect(
      this.page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }

  async goBack() {
    await this.navigation.gotoBack();
  }

  private async openShareMenu(name: string) {
    await setupClipboardPermissions(this.page);
    await this.row(name).getByTestId(ROW_MENU_BUTTON).click();
    await this.page.getByTestId(SHARE_OPTION).filter({ visible: true }).hover();
    await this.page
      .getByTestId(COPY_SHARED_LINK)
      .filter({ visible: true })
      .click();
  }

  async expectNoShareOption(name: string) {
    await this.row(name).getByTestId(ROW_MENU_BUTTON).click();
    await expect(
      this.page.getByTestId(DOWNLOAD_OPTION).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      this.page.getByTestId(SHARE_OPTION).filter({ visible: true }),
    ).toHaveCount(0);
    await this.page.keyboard.press("Escape");
  }

  // A link to one file needs no password but expires in 7 days
  async copyFileLink(name: string) {
    await this.openShareMenu(name);
    await this.toast.checkToastMessage(encryptedRoomsToasts.fileLinkCopied);
    return getLinkFromClipboard(this.page);
  }

  // A link to a folder or to the room is created only with a password
  private async saveLinkWithPassword() {
    const panel = this.page
      .getByTestId(MODAL)
      .filter({ has: this.page.getByTestId(LINK_SAVE_BUTTON) })
      .filter({ visible: true });
    await expect(
      panel.getByTestId(LINK_PASSWORD_TOGGLE).getByRole("checkbox"),
    ).toBeChecked();
    const passwordInput = panel.locator(LINK_PASSWORD_INPUT);
    // The field is disabled while the panel loads, and a click on Generate
    // then does nothing
    await expect(passwordInput).toBeEnabled();
    await panel.getByTestId(LINK_GENERATE_PASSWORD).click();
    await expect(passwordInput).not.toHaveValue("");
    const password = await passwordInput.inputValue();
    await panel.getByTestId(LINK_SAVE_BUTTON).click();
    await this.toast.checkToastMessage(encryptedRoomsToasts.passwordLinkCopied);
    return { link: await getLinkFromClipboard(this.page), password };
  }

  async createFolderLink(name: string) {
    await this.openShareMenu(name);
    return this.saveLinkWithPassword();
  }

  // The open room: Copy shared link in the menu of its header
  async createRoomLink() {
    await setupClipboardPermissions(this.page);
    await this.page.locator(FOLDER_ACTIONS).click();
    await this.page.getByTestId(ROOM_LINK_OPTION).click();
    return this.saveLinkWithPassword();
  }

  // Sharing settings open the Share tab of the info panel
  async revokeFileLink(name: string) {
    await this.row(name).getByTestId(ROW_MENU_BUTTON).click();
    await this.page.getByTestId(SHARE_OPTION).filter({ visible: true }).hover();
    await this.page.getByTestId(MANAGE_LINKS).filter({ visible: true }).click();
    await this.page
      .locator(INFO_PANEL_LINK_ITEM)
      .filter({ hasText: encryptedRoomsTexts.sharedLinkTitle })
      .getByLabel(LINK_ACTIONS)
      .click();
    await this.page.getByTestId(REVOKE_LINK).click();
    const dialog = this.page
      .getByTestId(MODAL)
      .filter({ has: this.page.getByTestId(REVOKE_SUBMIT) })
      .filter({ visible: true });
    // Revoking does not take back what was already opened
    await expect(dialog).toContainText(encryptedRoomsTexts.revokeWarning);
    await dialog.getByTestId(REVOKE_SUBMIT).click();
    await this.dismissToastSafely(encryptedRoomsToasts.linkRemoved);
  }

  // The saved edit comes back as a new version once the editor is closed
  async expectFileVersion(name: string, version: string) {
    await expect(this.row(name)).toContainText(version, { timeout: 60000 });
  }

  // The search runs in the browser over the decrypted names
  async search(query: string) {
    await this.page.getByTestId(SEARCH_INPUT).locator("input").fill(query);
  }

  async expectFilesListed(names: string[]) {
    await expect(this.page.locator(ROW)).toHaveCount(names.length);
    for (const name of names) {
      await expect(this.row(name)).toBeVisible();
    }
  }

  async expectEncryptedFile(name: string) {
    await expect(this.row(name).locator(ENCRYPTED_FILE_ICON)).toBeVisible();
  }

  async expectFileNotListed(name: string) {
    await expect(this.row(name)).toHaveCount(0);
  }

  // "Decrypted copy" shares option_download with its parent item
  private async download(name: string, option: string) {
    await this.row(name).getByTestId(ROW_MENU_BUTTON).click();
    await this.page.getByTestId(DOWNLOAD_OPTION).first().click();
    return this.waitForDownload(async () => {
      await this.page.getByTestId(option).click();
    });
  }

  async downloadDecryptedCopy(name: string) {
    return this.download(name, DOWNLOAD_DECRYPTED);
  }

  async downloadEncryptedCopy(name: string) {
    return this.download(name, DOWNLOAD_ENCRYPTED);
  }

  async expectKeyState(state: string) {
    await expect(this.keyIndicator).toHaveText(state);
  }

  async lockKeyNow() {
    await this.keyIndicator.click();
    await this.page.getByTestId(LOCK_NOW).click();
    await this.dismissToastSafely(encryptedRoomsToasts.keyLocked);
    await this.expectKeyState(encryptedRoomsTexts.keyLocked);
  }

  async openKeysManagementFromIndicator() {
    await this.keyIndicator.click();
    await this.page.getByTestId(KEYS_MANAGEMENT_LINK).click();
    await expect(this.page).toHaveURL(/\/profile\/keys-management/);
  }

  async expectLockedBlock() {
    await expect(this.page.getByTestId(LOCKED_BLOCK)).toBeVisible();
  }

  async openUnlockFromBlock() {
    await this.page.getByTestId(LOCKED_BLOCK_UNLOCK).click();
    await this.passphraseDialog.expectVisible();
  }

  // The key is locked again after sign-in, so entering a room asks for it
  async unlockOnEntry(passphrase: string) {
    await this.passphraseDialog.unlock(passphrase);
    await this.expectKeyState(encryptedRoomsTexts.keyUnlocked);
  }

  private async openPeopleList() {
    await this.page.locator(FOLDER_ACTIONS).click();
    await this.page.getByTestId(INVITE_OPTION).click();
    await this.inviteDialog.openPeopleList();
  }

  private selectorItem(name: string): Locator {
    return this.page.locator(SELECTOR_ITEM).filter({ hasText: name });
  }

  // People without a key are marked in the list, can still be picked, but
  // the panel refuses to add them
  async inviteMemberWithoutKey(name: string) {
    await this.openPeopleList();
    await expect(
      this.selectorItem(name).locator(SELECTOR_ITEM_MARK),
    ).toHaveText("No key");
    await this.selectorItem(name).click();
    await this.inviteDialog.contactsPanel.clickSelectButton();
    await this.page.getByTestId(INVITE_SEND_BUTTON).click();
    await expect(this.page.getByTestId(INVITE_NOT_INVITED)).toContainText(
      encryptedRoomsTexts.notInvited(name),
    );
    await this.page
      .getByRole("button", { name: "Cancel", exact: true })
      .filter({ visible: true })
      .last()
      .click();
    await expect(this.page.getByTestId(INVITE_SEND_BUTTON)).toHaveCount(0);
  }

  async inviteMember(name: string) {
    await this.openPeopleList();
    await expect(this.selectorItem(name)).toBeVisible();
    await expect(
      this.selectorItem(name).locator(SELECTOR_ITEM_MARK),
    ).toHaveCount(0);
    await this.selectorItem(name).click();
    await this.inviteDialog.contactsPanel.clickSelectButton();
    // After the invite the browser re-encrypts the file keys for the new
    // member; leaving the page before that leaves them with Access pending
    const keyWritten = this.page.waitForResponse(
      (res) =>
        FILE_ACCESS_URL.test(res.url()) &&
        res.request().method() === "PUT" &&
        res.ok(),
      { timeout: 60000 },
    );
    await this.page.getByTestId(INVITE_SEND_BUTTON).click();
    await this.dismissToastSafely(encryptedRoomsToasts.usersInvited);
    await keyWritten;
  }

  // The editor opens in a new tab and asks for the passphrase there too
  async openInEditor(name: string, passphrase: string) {
    const [editorPage] = await Promise.all([
      this.page.context().waitForEvent("page", { timeout: 30000 }),
      this.row(name).getByTestId(ROW_LINK).click(),
    ]);
    await new PassphraseDialog(editorPage).unlock(passphrase);
    const editor = new DocumentEditor(editorPage);
    await editor.waitForLoad();
    return { editorPage, editor };
  }
}

export default EncryptedRooms;
