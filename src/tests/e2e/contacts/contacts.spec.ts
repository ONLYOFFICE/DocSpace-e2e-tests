import { test } from "@/src/fixtures";
import Contacts from "@/src/objects/contacts/Contacts";
import {
  ADMIN_OWNER_NAME,
  contactsActionsMenu,
  contactSort,
  contactTypes,
  GROUP_NAME,
  groupsContextMenuOption,
  membersContextMenuOption,
  toastMessages,
  userEmails,
} from "@/src/utils/constants/contacts";
import { FAKER } from "@/src/utils/helpers/faker";

const faker = new FAKER();

test.describe(() => {
  let contacts: Contacts;

  test.beforeEach(async ({ page, api, login }) => {
    contacts = new Contacts(page, api.portalDomain);
    await login.loginToPortal();
    await contacts.open();
  });

  test("Empty view", async () => {
    await test.step("Check Try Business bar is visible on unpaid portal", async () => {
      await contacts.checkTryBusinessBarVisible();
    });

    await test.step("Check members empty view", async () => {
      await contacts.table.checkRowExistByNameText(ADMIN_OWNER_NAME);

      await contacts.table.openSettings();
      await contacts.table.closeSettings();
    });

    await test.step("Check groups empty view", async () => {
      await contacts.openTab("Groups");
      await contacts.checkEmptyGroupsExist();
    });

    await test.step("Check guests empty view", async () => {
      await contacts.openTab("Guests");
      await contacts.checkEmptyGuestsExist();
    });
  });

  test("Invite dialog", async () => {
    const invite = contactsActionsMenu.invite;

    await test.step("Open invite dialog", async () => {
      await contacts.navigation.clickHeaderSubmenuOption(
        invite.label,
        invite.submenu.docspaceAdmin,
      );
    });

    await test.step("Add user to invite list", async () => {
      await contacts.inviteDialog.fillSearchInviteInput(
        userEmails.docspaceAdmin,
      );
      await contacts.inviteDialog.checkUserExist(userEmails.docspaceAdmin);

      await contacts.inviteDialog.clickAddUserToInviteList(
        userEmails.docspaceAdmin,
      );
      await contacts.inviteDialog.checkAddedUserExist(userEmails.docspaceAdmin);
      await contacts.inviteDialog.close();
    });

    await test.step("Invite user and verify in table", async () => {
      await contacts.inviteUser(
        userEmails.docspaceAdmin,
        contactTypes.docspaceAdmin,
      );
    });
  });

  test("Change owner name", async () => {
    const { firstName, lastName } = faker.generateUser();
    const newFullName = `${firstName} ${lastName}`;

    await test.step("Change owner name and verify", async () => {
      await contacts.changeName(firstName, lastName);
      await contacts.table.checkRowExistByNameText(newFullName);
    });
  });

  // A member's email: the owner's own one changes at once and the portal
  // could not be deleted after the test
  test("Send change email instructions", async ({ apiSdk }) => {
    const { userData } = await apiSdk.profiles.addMember("owner", "User");
    await contacts.open();
    await contacts.sendChangeEmailInstructions(
      `${userData.firstName} ${userData.lastName}`,
      "newemail@test.com",
    );
  });

  test("Send change password instructions", async () => {
    await contacts.sendChangePasswordInstructions();
    await contacts.removeToast(toastMessages.passwordChangeInstructions);
  });

  test("Change portal owner", async ({ apiSdk }) => {
    const { userData } = await apiSdk.profiles.addMember(
      "owner",
      "DocSpaceAdmin",
    );
    const userName = `${userData.firstName} ${userData.lastName}`;
    await contacts.submitChangeOwner(userName);
  });

  test("Reassign data and delete user", async ({ apiSdk }) => {
    // A pending (never-activated) invited user has nothing to reassign, and
    // the reassignment job never reaches completion for that edge case - use
    // a real activated user so the reassign-and-delete flow is genuine.
    const { userData } = await apiSdk.profiles.addMember("owner", "User");
    const userDisplayName = `${userData.firstName} ${userData.lastName}`;
    await contacts.open();

    await test.step("Disable user", async () => {
      await contacts.table.selectRow(userDisplayName);
      await contacts.disableUser();
      await contacts.table.checkDisabledUserExist(userDisplayName);
    });

    await test.step("Delete user via context menu dialog", async () => {
      await contacts.table.openContextMenu(userDisplayName);
      await contacts.table.clickContextMenuOption(
        membersContextMenuOption.delete,
      );
      await contacts.dialog.checkDialogTitleExist("Delete user");
      await contacts.confirmDeleteFromDialog();

      // Wait for the actual reassignment completion signal instead of
      // guessing from a fixed delay - the user isn't deleted until this
      // finishes, however long it takes.
      await contacts.waitForReassignmentCompleteAndClose();

      await contacts.expectUserRemoved(userDisplayName);
    });
  });

  test("Reassign data and delete a not-yet-activated user", async () => {
    await contacts.inviteUser(
      userEmails.user,
      contactsActionsMenu.invite.submenu.user,
    );

    await test.step("Disable user", async () => {
      await contacts.table.selectRow(userEmails.user);
      await contacts.disableUser();
      await contacts.table.checkDisabledUserExist(userEmails.user);
    });

    await test.step("Delete user via context menu dialog", async () => {
      await contacts.table.openContextMenu(userEmails.user);
      await contacts.table.clickContextMenuOption(
        membersContextMenuOption.delete,
      );
      await contacts.dialog.checkDialogTitleExist("Delete user");
      await contacts.confirmDeleteFromDialog();
      await contacts.waitForReassignmentCompleteAndClose();
      await contacts.expectUserRemoved(userEmails.user);
    });
  });

  test("Groups management", async () => {
    await contacts.inviteUsers();

    await test.step("Create group", async () => {
      await contacts.openTab("Groups");
      await contacts.navigation.openCreateGroupDialog();
      await contacts.groupDialog.checkDialogExist();
      await contacts.groupDialog.fillGroupName(GROUP_NAME);
      await contacts.groupDialog.openAddMembersSelector();
      await contacts.groupDialog.selectContact(userEmails.roomAdmin);
      await contacts.groupDialog.submitSelectContacts();
      await contacts.groupDialog.openHeadOfGroupSelector();
      await contacts.groupDialog.selectContact(userEmails.docspaceAdmin, true);
      await contacts.groupDialog.removeContact(userEmails.docspaceAdmin);
      await contacts.groupDialog.openHeadOfGroupSelector();
      await contacts.groupDialog.selectContact(userEmails.docspaceAdmin, true);
      await contacts.groupDialog.submitCreateGroup();
      await contacts.groupDialog.close();
    });

    await test.step("Edit group name", async () => {
      await contacts.table.openContextMenu(GROUP_NAME);
      await contacts.table.clickContextMenuOption(
        groupsContextMenuOption.editGroup,
      );
      await contacts.dialog.checkDialogTitleExist("Edit group");
      await contacts.groupDialog.fillGroupName(GROUP_NAME + " EDITED");
      await contacts.groupDialog.submitEditGroup();
    });

    await test.step("Revert group name", async () => {
      await contacts.table.openContextMenu(GROUP_NAME + " EDITED");
      await contacts.table.clickContextMenuOption(
        groupsContextMenuOption.editGroup,
      );
      await contacts.dialog.checkDialogTitleExist("Edit group");
      await contacts.groupDialog.fillGroupName(GROUP_NAME);
      await contacts.groupDialog.submitEditGroup();
      await contacts.table.openSettings();
      await contacts.infoPanel.close();
    });

    await test.step("Filter and search groups", async () => {
      await contacts.groupsFilter.openDropdownSortBy();
      await contacts.groupsFilter.openFilterDialog();
      await contacts.dialog.close();

      await contacts.groupsFilter.fillSearchContactsInputAndCheckRequest(
        GROUP_NAME,
      );

      await contacts.groupsFilter.fillSearchContactsInputAndCheckRequest(
        "empty_search",
      );
      await contacts.table.checkRowNotExist(GROUP_NAME);
      await contacts.groupsFilter.clearFilter();
      await contacts.table.checkRowExist(GROUP_NAME);
    });

    await test.step("Delete group", async () => {
      await contacts.openDeleteGroupDialog();
      await contacts.dialog.close();

      await contacts.table.selectGroupRow(GROUP_NAME);
      await contacts.deleteGroup();
      await contacts.table.checkRowNotExist(GROUP_NAME);
    });
  });

  test("Cannot create group without head of group - Create button is disabled", async () => {
    await contacts.openTab("Groups");
    await contacts.navigation.openCreateGroupDialog();
    await contacts.groupDialog.checkDialogExist();

    await test.step("Create button is disabled with no name and no head", async () => {
      await contacts.groupDialog.expectCreateButtonDisabled();
    });

    await test.step("Create button is disabled with name but no head", async () => {
      await contacts.groupDialog.fillGroupName("Group Without Head");
      await contacts.groupDialog.expectCreateButtonDisabled();
    });

    await test.step("Create button is disabled with members added but still no head", async () => {
      await contacts.groupDialog.openAddMembersSelector();
      await contacts.groupDialog.selectContact(ADMIN_OWNER_NAME);
      await contacts.groupDialog.submitSelectContacts();
      await contacts.groupDialog.expectCreateButtonDisabled();
    });
  });

  test("Members filter and sort", async () => {
    await contacts.inviteUsers();

    await test.step("Open info panel and check options", async () => {
      await contacts.infoPanel.open();
      await contacts.table.selectRowByNameText(ADMIN_OWNER_NAME);
      await contacts.infoPanel.openContactsOptions();
      await contacts.infoPanel.close();
    });

    await test.step("Sort by type", async () => {
      await contacts.peopleFilter.applySort(contactSort.type);
    });

    await test.step("Sort by email", async () => {
      await contacts.peopleFilter.applySort(contactSort.email);
    });

    await test.step("Search for existing user", async () => {
      await contacts.peopleFilter.fillSearchContactsInputAndCheckRequest(
        ADMIN_OWNER_NAME,
      );
      await contacts.table.checkRowExistByNameText(ADMIN_OWNER_NAME);
    });

    await test.step("Search returns empty results", async () => {
      await contacts.peopleFilter.fillSearchContactsInputAndCheckRequest(
        "empty_search",
      );
    });

    await test.step("Clear filter and verify all users visible", async () => {
      await contacts.peopleFilter.clearFilter();
      await contacts.table.checkRowExistByNameText(ADMIN_OWNER_NAME);
    });
  });
});
