import { getPortalUrl } from "../../../config";
import { waitForGetPeopleResponse } from "./api/index";
import { expect, Page } from "@playwright/test";

import BaseDialog from "../common/BaseDialog";
import ContactsArticle from "./ContactsArticle";
import ContactsNavigation, { navActions } from "./ContactsNavigation";
import {
  ADMIN_OWNER_NAME,
  contactsActionsMenu,
  GROUP_NAME,
  groupsContextMenuOption,
  membersContextMenuOption,
  ownerContextMenuOption,
  TContactsContextMenuOption,
  TContactType,
  toastMessages,
  TUserEmail,
  userEmails,
} from "@/src/utils/constants/contacts";
import { BaseContextMenu } from "../common/BaseContextMenu";
import ContactsInfoPanel from "./ContactsInfoPanel";
import ContactsInviteDialog from "./ContactsInviteDialog";
import ContactsTable from "./ContactsTable";
import ContactsReassignmentDialog from "./ContactsReassignmentDialog";
import ContactsGroupDialog from "./ContactsGroupDialog";
import { TMenuItem } from "../common/BaseMenu";
import { BaseDropdown } from "../common/BaseDropdown";
import BasePage from "../common/BasePage";
import BaseSelector from "../common/BaseSelector";
import ContactsFilter from "./ContactsFilter";
import ContactsAiLimit from "./ContactsAiLimit";

class Contacts extends BasePage {
  private portalDomain: string;

  private contextMenu: BaseContextMenu;
  dialog: BaseDialog;
  peopleFilter: ContactsFilter;
  groupsFilter: ContactsFilter;

  article: ContactsArticle;
  navigation: ContactsNavigation;
  infoPanel: ContactsInfoPanel;
  inviteDialog: ContactsInviteDialog;
  table: ContactsTable;
  reassignmentDialog: ContactsReassignmentDialog;
  groupDialog: ContactsGroupDialog;
  changeContactTypeDropdown: BaseDropdown;
  aiLimit: ContactsAiLimit;

  constructor(page: Page, portalDomain: string) {
    super(page);
    this.portalDomain = portalDomain;

    this.table = new ContactsTable(page);
    this.dialog = new BaseDialog(page);
    this.peopleFilter = new ContactsFilter(page);
    this.groupsFilter = new ContactsFilter(page, true);
    this.infoPanel = new ContactsInfoPanel(page);
    this.article = new ContactsArticle(page);
    this.navigation = new ContactsNavigation(page);
    this.contextMenu = new BaseContextMenu(page);
    this.inviteDialog = new ContactsInviteDialog(page);
    this.reassignmentDialog = new ContactsReassignmentDialog(page);
    this.groupDialog = new ContactsGroupDialog(page);
    this.aiLimit = new ContactsAiLimit(page, this.table);
    this.changeContactTypeDropdown = new BaseDropdown(page, {
      menu: this.page
        .locator('[data-testid="dropdown"]')
        .filter({ has: this.page.locator('[id^="menu_change-"]') }),
    });
  }

  async open() {
    await this.page.goto(`${getPortalUrl(this.portalDomain)}/accounts/people`, {
      waitUntil: "load",
    });
    await expect(this.page).toHaveURL(/.*accounts\/people.*/);
  }

  private async performContactAction(
    actionType: keyof typeof navActions,
    source: "header" | "table" = "header",
    contextMenuOption: TContactsContextMenuOption,
    toastMessage: string,
  ) {
    switch (source) {
      case "header":
        await this.navigation.performAction(navActions[actionType]);
        break;
      case "table":
        await this.table.clickContextMenuOption(contextMenuOption);
        await this.page.locator(navActions[actionType].button).click();
        break;
    }
    await this.removeToast(toastMessage);
  }

  async deleteUser(source: "header" | "table" = "header") {
    await this.performContactAction(
      "delete",
      source,
      membersContextMenuOption.delete,
      toastMessages.changesSaved,
    );
  }

  async confirmDeleteFromDialog() {
    const reassignStarted = this.page.waitForResponse(
      (r) =>
        r.url().includes("api/2.0/people/reassign/start") &&
        r.request().method() === "POST",
    );
    await this.page.locator(navActions.delete.submit).click();
    expect((await reassignStarted).status()).toBe(200);
  }

  async expectUserEmailInTable(userEmail: string) {
    await expect(this.table.tableContainer.getByText(userEmail)).toBeVisible();
  }

  async waitForReassignmentCompleteAndClose() {
    await this.reassignmentDialog.checkReassignmentTitleExist();
    await this.reassignmentDialog.checkAllDataTransfered();
    await this.reassignmentDialog.close();
  }

  async expectUserRemoved(userTitle: string) {
    await expect(async () => {
      const peopleResponse = waitForGetPeopleResponse(this.page);
      await this.open();
      await peopleResponse;
      await this.table.checkRowNotExist(userTitle);
    }).toPass({ timeout: 90000 });
  }

  async disableUser(source: "header" | "table" = "header") {
    await this.performContactAction(
      "disable",
      source,
      membersContextMenuOption.disable,
      toastMessages.userStatusChanged,
    );
  }

  async enableUser(source: "header" | "table" = "header") {
    await this.performContactAction(
      "enable",
      source,
      membersContextMenuOption.enable,
      toastMessages.userStatusChanged,
    );
  }

  async deleteGroup(source: "header" | "table" = "header") {
    await this.performContactAction(
      "deleteGroup",
      source,
      groupsContextMenuOption.delete,
      toastMessages.groupDeleted,
    );
  }

  async deleteGuest(source: "header" | "table" = "header") {
    await this.performContactAction(
      "delete",
      source,
      membersContextMenuOption.delete,
      toastMessages.guestDeleted,
    );
  }

  async enableGuest(source: "header" | "table" = "header") {
    await this.performContactAction(
      "enable",
      source,
      membersContextMenuOption.enable,
      toastMessages.guestStatusChanged,
    );
  }

  async disableGuest(source: "header" | "table" = "header") {
    await this.performContactAction(
      "disable",
      source,
      membersContextMenuOption.disable,
      toastMessages.guestStatusChanged,
    );
  }

  async openTab(tab: "Members" | "Groups" | "Guests") {
    const itemId: Record<typeof tab, string> = {
      Members: "accounts-members",
      Groups: "accounts-groups",
      Guests: "accounts-guests",
    };
    const urlSegment: Record<typeof tab, string> = {
      Members: "people",
      Groups: "groups",
      Guests: "guests",
    };
    const tabLocator = this.page.locator(`[data-item-id="${itemId[tab]}"]`);
    await expect(tabLocator).toBeVisible();
    await tabLocator.click();
    await expect(this.page).toHaveURL(
      new RegExp(`accounts/${urlSegment[tab]}`),
    );
  }

  async openSubmenu(source: "header" | "table" | "article") {
    switch (source) {
      case "header":
        await this.navigation.openCreateDropdown();
        break;
      case "table":
        {
          await this.table.openFooterContextMenu();
          await this.contextMenu.hoverOption(contactsActionsMenu.invite.label);
        }
        break;
      case "article":
        await this.article.openInviteSubmenu();
        break;
    }
  }

  async closeWarningModalIfPresent() {
    const modal = this.page.locator("#modal-onMouseDown-close").first();
    const cancel = this.page.getByRole("button", { name: "Cancel" });
    for (
      let i = 0;
      i < 4 && (await modal.isVisible().catch(() => false));
      i++
    ) {
      await cancel
        .last()
        .click({ timeout: 3000 })
        .catch(() => {});
    }
  }

  async dismissPaymentModalIfPresent() {
    for (let i = 0; i < 4; i++) {
      let acted = false;
      for (const title of ["Warning", "Top up"]) {
        const cancel = this.page
          .getByRole("dialog")
          .filter({ hasText: title })
          .first()
          .getByRole("button", { name: "Cancel" })
          .first();
        if (await cancel.isVisible().catch(() => false)) {
          await cancel.click({ timeout: 3000 }).catch(() => {});
          acted = true;
        }
      }
      if (!acted) break;
      await this.page.waitForTimeout(200);
    }
  }

  async inviteUsers() {
    const { submenu } = contactsActionsMenu.invite;
    await this.inviteUser(userEmails.docspaceAdmin, submenu.docspaceAdmin);
    await this.inviteUser(userEmails.roomAdmin, submenu.user);
    await this.inviteUser(userEmails.user, submenu.user);
  }

  async inviteUser(userEmail: TUserEmail, userType: TContactType) {
    await this.navigation.clickHeaderSubmenuOption(
      contactsActionsMenu.invite.label,
      userType,
    );

    await this.inviteDialog.fillSearchInviteInput(userEmail);
    await this.inviteDialog.checkUserExist(userEmail);
    await this.inviteDialog.clickAddUserToInviteList(userEmail);
    await this.inviteDialog.checkAddedUserExist(userEmail);
    const promise = waitForGetPeopleResponse(this.page);
    await this.inviteDialog.submitInviteDialog();
    await promise;
    await this.table.checkRowExist(userEmail);
    await this.dismissToastSafely(toastMessages.usersInvited);
    await this.closeWarningModalIfPresent();
  }

  async openChangeContactTypeDialog(user: string, menuItem: TMenuItem) {
    await this.table.selectRow(user);
    await this.navigation.openChangeTypeDropdown();
    await this.changeContactTypeDropdown.clickOption(menuItem);
    await this.dialog.checkDialogTitleExist("Change contact type");
  }

  async openChangeOwnerDialog() {
    await this.table.openContextMenuByNameText(ADMIN_OWNER_NAME);
    await this.table.clickContextMenuOption(ownerContextMenuOption.changeOwner);
    await this.dialog.checkDialogTitleExist("Change owner");
  }

  async openChangeNameDialog() {
    await this.table.openContextMenuByNameText(ADMIN_OWNER_NAME);
    await this.table.clickContextMenuOption(ownerContextMenuOption.changeName);
    await this.dialog.checkDialogTitleExist("Change name");
  }

  async openChangeEmailDialog(userName: string) {
    await this.table.openContextMenuByNameText(userName);
    await this.table.clickContextMenuOption(ownerContextMenuOption.changeEmail);
    await this.dialog.checkDialogTitleExist("Change email");
  }

  async openDeleteGroupDialog() {
    await this.table.openContextMenu(GROUP_NAME);
    await this.table.clickContextMenuOption(groupsContextMenuOption.delete);
    await this.dialog.checkDialogTitleExist("Delete group");
  }

  async openChangePasswordDialog() {
    await this.table.openContextMenuByNameText(ADMIN_OWNER_NAME);
    await this.table.clickContextMenuOption(
      ownerContextMenuOption.changePassword,
    );
    await this.dialog.checkDialogTitleExist("Change password");
  }

  async openChooseFromList() {
    const chooseFromListButton = this.page
      .locator(".selector-add-button")
      .filter({
        hasText: "Choose from list",
      });
    await expect(chooseFromListButton).toBeVisible();
    await chooseFromListButton.click();
  }

  async changeName(firstName: string, lastName: string) {
    await this.openChangeNameDialog();
    await this.page
      .getByTestId("change_name_first_name_field_input")
      .fill(firstName);
    await this.page
      .getByTestId("change_name_last_name_field_input")
      .fill(lastName);
    await this.page.getByTestId("dialog_change_name_save_button").click();
    await this.removeToast(toastMessages.changesSaved);
  }

  async sendChangeEmailInstructions(userName: string, newEmail: string) {
    await this.openChangeEmailDialog(userName);
    await this.page.locator("#new-email").fill(newEmail);
    await this.page.getByRole("button", { name: "Send" }).click();
    await this.removeAllToast();
  }

  async sendChangePasswordInstructions() {
    await this.openChangePasswordDialog();
    await this.page.getByTestId("change_password_send_button").click();
  }

  async submitChangeOwner(userEmail: string) {
    await this.openChangeOwnerDialog();
    await this.openChooseFromList();
    const selector = new BaseSelector(this.page);
    await selector.selectItemByTextGlobal(userEmail);
    await this.page.getByTestId("selector_submit_button").click();
    await this.page.getByTestId("change_portal_owner_change_button").click();
    await this.removeAllToast();
  }

  async submitChangeContactTypeDialog() {
    await this.page.locator("#change-user-type-modal_submit").click();
    await this.removeToast(toastMessages.userTypeChanged);
  }

  async dismissQuotaWarning() {
    await this.dismissPaymentModalIfPresent();
  }

  async selectAllContacts() {
    await this.table.selectRowByIndex(1);
    await this.navigation.clickSelectAllCheckbox();
  }

  async closeMenu() {
    await this.contextMenu.close();
  }

  async createGroupWithMembers(groupName: string, memberEmails: string[]) {
    await this.openTab("Groups");
    await this.navigation.openCreateGroupDialog();
    await this.groupDialog.fillGroupName(groupName);
    // Last email becomes head of group (required); it stays even if others are removed
    const headEmail = memberEmails[memberEmails.length - 1];
    const regularMembers = memberEmails.slice(0, -1);
    await this.groupDialog.openHeadOfGroupSelector();
    await this.groupDialog.selectContact(headEmail);
    await this.groupDialog.submitSelectContacts();
    if (regularMembers.length > 0) {
      await this.groupDialog.openAddMembersSelector();
      for (const email of regularMembers) {
        await this.groupDialog.selectContact(email);
      }
      await this.groupDialog.submitSelectContacts();
    }
    await this.groupDialog.submitCreateGroup();
    await this.table.checkRowExist(groupName);
  }

  async deleteGroupByName(groupName: string) {
    await this.openTab("Groups");
    await this.table.selectGroupRow(groupName);
    await this.deleteGroup();
  }

  async removeUserFromGroup(groupName: string, userEmail: string) {
    await this.openTab("Groups");
    await this.table.openContextMenu(groupName);
    await this.table.clickContextMenuOption(groupsContextMenuOption.editGroup);
    await this.dialog.checkDialogTitleExist("Edit group");
    await this.groupDialog.removeContact(userEmail);
    await this.groupDialog.submitEditGroup();
  }

  async checkEmptyGroupsExist() {
    await expect(this.page.getByText("No groups yet")).toBeVisible();
    await expect(
      this.page.getByText("Groups you create will show up here"),
    ).toBeVisible();
  }

  async checkEmptyGuestsExist() {
    await expect(this.page.getByText("No guests yet")).toBeVisible();
    await expect(
      this.page.getByText("Guests you invite to your rooms will show up here."),
    ).toBeVisible();
  }
}

export default Contacts;
