import { readFile } from "fs/promises";
import path from "path";
import { BrowserContext, expect } from "@playwright/test";
import { test } from "@/src/fixtures";
import EncryptedRooms from "@/src/objects/rooms/EncryptedRooms";
import MyRooms from "@/src/objects/rooms/Rooms";
import EncryptedLinkPage from "@/src/objects/rooms/EncryptedLinkPage";
import KeysManagement from "@/src/objects/profile/KeysManagement";
import Security from "@/src/objects/settings/security/Security";
import {
  expectNoRequestCarries,
  recordRequests,
} from "@/src/utils/helpers/requestRecorder";
import {
  cleanupIncognitoContext,
  setupIncognitoContext,
} from "@/src/utils/helpers/linkTest";
import { readDocxText } from "@/src/utils/helpers/docx";
import {
  encryptedRoomsTexts,
  ENCRYPTED_FILE_SIGNATURE,
  passphrases,
} from "@/src/utils/constants/encryptedRooms";

const ROOM = "Encrypted room";
const FILE_PATH = path.resolve("data/documents/test-document.docx");
const FILE_NAME = "test-document";
const OTHER_FILE_PATH = path.resolve("data/documents/test-contract.docx");
const OTHER_FILE_NAME = "test-contract";
const OTHER_FILE_NAME_PART = "contract";
const DOCUMENT = "Secret notes";
const DOCUMENT_TEXT = "Quarterly plan alpha";
// The editor may drop the first keystrokes and capitalises the first letter,
// so the check reads the end of the typed text
const DOCUMENT_TEXT_SAVED = "plan alpha";
const FOLDER = "Secret folder";
const NEW_FILES = {
  document: "Secret notes",
  spreadsheet: "Secret sheet",
  presentation: "Secret slides",
  "pdf-form": "Secret form",
} as const;

test.describe("Encrypted rooms", () => {
  let encryptedRooms: EncryptedRooms;

  test.beforeEach(async ({ page, api, login }) => {
    encryptedRooms = new EncryptedRooms(page, api.portalDomain);
    await login.loginToPortal();
  });

  test("The owner creates an encryption key with a strong passphrase", async () => {
    await test.step("The sidebar section offers to create a key", async () => {
      await encryptedRooms.openFromSidebar();
      await encryptedRooms.expectSidebarSection();
      await encryptedRooms.expectNoKeyView();
    });

    await test.step("A weak passphrase is not accepted", async () => {
      await encryptedRooms.startKeySetup();
      await encryptedRooms.keySetup.start();
      await encryptedRooms.keySetup.fillPassphrase(passphrases.weak);
      await encryptedRooms.keySetup.expectPassphraseRejected();
    });

    await test.step("The key is created after the recovery phrase is saved", async () => {
      await encryptedRooms.keySetup.fillPassphrase(passphrases.owner);
      await encryptedRooms.keySetup.continueToRecoveryPhrase();
      await encryptedRooms.keySetup.confirmRecoveryPhraseAndCreate();
    });

    await test.step("The section offers to create an encrypted room", async () => {
      await encryptedRooms.expectNoRoomsView();
    });
  });

  test("Files of an encrypted room are stored encrypted and decrypted for the user", async ({
    page,
    api,
  }) => {
    await test.step("Create a key and an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("The room is listed in Encrypted rooms only", async () => {
      await encryptedRooms.open();
      await encryptedRooms.expectRoomListed(ROOM);
      // MyRooms.open() expects the empty Rooms list
      await new MyRooms(page, api.portalDomain).open();
    });

    await test.step("After the reload the key is locked and the room asks for it", async () => {
      await encryptedRooms.open();
      await encryptedRooms.openRoom(ROOM);
      await encryptedRooms.unlockOnEntry(passphrases.owner);
    });

    await test.step("Upload a file", async () => {
      await encryptedRooms.uploadToEmptyRoom(FILE_PATH);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
    });

    const original = await readFile(FILE_PATH);

    await test.step("The decrypted copy is the uploaded file", async () => {
      const download = await encryptedRooms.downloadDecryptedCopy(FILE_NAME);
      expect(download.suggestedFilename()).toBe(`${FILE_NAME}.docx`);
      expect((await readFile(await download.path())).equals(original)).toBe(
        true,
      );
    });

    await test.step("The encrypted copy is what the server stores", async () => {
      const download = await encryptedRooms.downloadEncryptedCopy(FILE_NAME);
      const encrypted = await readFile(await download.path());
      expect(encrypted.subarray(0, 4).toString("ascii")).toBe(
        ENCRYPTED_FILE_SIGNATURE,
      );
      expect(encrypted.equals(original)).toBe(false);
    });
  });

  test("A locked key hides the file names until it is unlocked", async () => {
    await test.step("Create a key, a room and upload a file", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
      await encryptedRooms.uploadToEmptyRoom(FILE_PATH);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
    });

    await test.step("Lock now hides the file name", async () => {
      await encryptedRooms.lockKeyNow();
      await encryptedRooms.expectLockedBlock();
      await encryptedRooms.expectFileNotListed(FILE_NAME);
    });

    await test.step("Unlocked, the file is shown again", async () => {
      await encryptedRooms.openUnlockFromBlock();
      await encryptedRooms.passphraseDialog.unlock(passphrases.owner);
      await encryptedRooms.expectKeyState(encryptedRoomsTexts.keyUnlocked);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
    });
  });

  // After a reload the key is locked, and entering the room asks for it
  test("A wrong passphrase does not unlock the key", async () => {
    await test.step("Create a key and an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("A wrong passphrase is refused on entering the room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.openRoom(ROOM);
      await encryptedRooms.passphraseDialog.expectWrongPassphraseRejected(
        passphrases.member,
      );
      await encryptedRooms.expectKeyState(encryptedRoomsTexts.keyLocked);
    });
  });

  test("Keys management shows the encryption key", async ({ page }) => {
    await test.step("Create a key and an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("Keys management shows the unlocked key", async () => {
      await encryptedRooms.openKeysManagementFromIndicator();
      await new KeysManagement(page).expectKeyShown(
        encryptedRoomsTexts.keyUnlocked,
      );
    });
  });

  test("An edited document is saved encrypted with the edit", async () => {
    await test.step("Create a key and an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("Create a document and edit it", async () => {
      const editor = await encryptedRooms.createFirstFile(
        "document",
        DOCUMENT,
        passphrases.owner,
      );
      await editor.typeText(DOCUMENT_TEXT);
      await editor.saveAndClose();
      await encryptedRooms.expectFileVersion(DOCUMENT, "V.2");
      await encryptedRooms.expectEncryptedFile(DOCUMENT);
    });

    await test.step("The decrypted copy has the edit", async () => {
      const download = await encryptedRooms.downloadDecryptedCopy(DOCUMENT);
      expect(readDocxText(await readFile(await download.path()))).toContain(
        DOCUMENT_TEXT_SAVED,
      );
    });
  });

  // The server keeps the names encrypted, so the search runs in the browser
  test("Search in an encrypted room finds a file by a part of its name", async () => {
    await test.step("A room with two files", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
      await encryptedRooms.uploadToEmptyRoom([FILE_PATH, OTHER_FILE_PATH]);
      await encryptedRooms.expectFilesListed([FILE_NAME, OTHER_FILE_NAME]);
    });

    await test.step("Search by a part of the name", async () => {
      await encryptedRooms.search(OTHER_FILE_NAME_PART);
      await encryptedRooms.expectFilesListed([OTHER_FILE_NAME]);
    });
  });

  test("Every file type and a folder are created encrypted", async () => {
    await test.step("Create a key and an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("A spreadsheet from the empty room", async () => {
      const editor = await encryptedRooms.createFirstFile(
        "spreadsheet",
        NEW_FILES.spreadsheet,
        passphrases.owner,
      );
      await editor.close();
      await encryptedRooms.expectEncryptedFile(NEW_FILES.spreadsheet);
    });

    for (const type of ["document", "presentation", "pdf-form"] as const) {
      await test.step(`A ${type} from the New menu`, async () => {
        const editor = await encryptedRooms.createFile(
          type,
          NEW_FILES[type],
          passphrases.owner,
        );
        await editor.close();
        await encryptedRooms.expectEncryptedFile(NEW_FILES[type]);
      });
    }

    await test.step("A folder from the New menu", async () => {
      await encryptedRooms.createFolder(FOLDER);
      await encryptedRooms.openFolder(FOLDER);
      await encryptedRooms.uploadToEmptyRoom(FILE_PATH);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
    });
  });

  test("People without a key cannot join an encrypted room", async ({
    apiSdk,
    login,
  }) => {
    const { userData: member } = await apiSdk.profiles.addMemberWithId(
      "owner",
      "User",
    );
    const { userData: guest } = await apiSdk.profiles.addMemberWithId(
      "owner",
      "Guest",
    );

    await test.step("The owner creates an encrypted room", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
    });

    await test.step("A user without a key is not invited", async () => {
      await encryptedRooms.inviteMemberWithoutKey(
        `${member.firstName} ${member.lastName}`,
      );
    });

    await test.step("The user is offered key setup", async () => {
      await login.logout();
      await login.loginWithCredentials(member.email, member.password);
      await encryptedRooms.open();
      await encryptedRooms.expectNoKeyView();
    });

    await test.step("A guest is offered no key setup", async () => {
      await login.logout();
      await login.loginWithCredentials(guest.email, guest.password);
      await encryptedRooms.open();
      await encryptedRooms.expectInvitedOnlyView();
    });
  });

  test("A member with a key reads and opens the files of the room", async ({
    apiSdk,
    login,
  }) => {
    const { userData: member } = await apiSdk.profiles.addMemberWithId(
      "owner",
      "User",
    );

    await test.step("The user creates a key but cannot create rooms", async () => {
      await login.logout();
      await login.loginWithCredentials(member.email, member.password);
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.member);
      await encryptedRooms.expectInvitedOnlyView();
    });

    await test.step("The owner invites the user to a room with a file", async () => {
      await login.logout();
      await login.loginToPortal();
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
      await encryptedRooms.uploadToEmptyRoom(FILE_PATH);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
      await encryptedRooms.inviteMember(
        `${member.firstName} ${member.lastName}`,
      );
    });

    await test.step("The user downloads the file decrypted", async () => {
      await login.logout();
      await login.loginWithCredentials(member.email, member.password);
      await encryptedRooms.open();
      await encryptedRooms.openRoom(ROOM);
      await encryptedRooms.unlockOnEntry(passphrases.member);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
      const download = await encryptedRooms.downloadDecryptedCopy(FILE_NAME);
      expect(
        (await readFile(await download.path())).equals(
          await readFile(FILE_PATH),
        ),
      ).toBe(true);
    });

    await test.step("The user opens the file in the editor", async () => {
      const { editorPage } = await encryptedRooms.openInEditor(
        FILE_NAME,
        passphrases.member,
      );
      await expect(editorPage).toHaveTitle(new RegExp(`^${FILE_NAME}\\.docx`));
      await editorPage.close();
    });
  });
});

test.describe("Encrypted rooms: external links", () => {
  let encryptedRooms: EncryptedRooms;
  let visitor: EncryptedLinkPage;
  let visitorContext: BrowserContext | null = null;
  let original: Buffer;

  test.beforeEach(async ({ page, api, login, browser }) => {
    encryptedRooms = new EncryptedRooms(page, api.portalDomain);
    await login.loginToPortal();
    const incognito = await setupIncognitoContext(browser);
    visitorContext = incognito.context;
    visitor = new EncryptedLinkPage(incognito.page);
    original = await readFile(FILE_PATH);

    await test.step("Precondition: an encrypted room with files", async () => {
      await encryptedRooms.open();
      await encryptedRooms.createKey(passphrases.owner);
      await encryptedRooms.createRoom(ROOM);
      await encryptedRooms.uploadToEmptyRoom([FILE_PATH, OTHER_FILE_PATH]);
      await encryptedRooms.expectEncryptedFile(FILE_NAME);
      await encryptedRooms.expectEncryptedFile(OTHER_FILE_NAME);
    });
  });

  test.afterEach(async () => {
    await cleanupIncognitoContext(visitorContext, null);
    visitorContext = null;
  });

  test("A visitor without an account downloads the linked file decrypted", async () => {
    const link = await encryptedRooms.copyFileLink(FILE_NAME);
    const secret = link.split("#")[1];
    const visitorRequests = recordRequests(visitor.page);

    await test.step("The visitor downloads the file", async () => {
      await visitor.open(link);
      const download = await visitor.download(`${FILE_NAME}.docx`);
      expect((await readFile(await download.path())).equals(original)).toBe(
        true,
      );
    });

    // The key is in the part after #, which the page keeps to itself
    await test.step("The key of the link is sent and stored nowhere", async () => {
      expectNoRequestCarries(visitorRequests.stop(), secret);
      await visitor.expectSecretNotStored(secret);
    });
  });

  test("A file link lists only its own file", async () => {
    const link = await encryptedRooms.copyFileLink(FILE_NAME);
    await visitor.open(link);
    await visitor.expectOnlyFiles([`${FILE_NAME}.docx`]);
  });

  // The key is in the part after #, which the server never gets
  test("A link without its key decrypts nothing", async () => {
    const link = await encryptedRooms.copyFileLink(FILE_NAME);
    await visitor.open(link.split("#")[0]);
    await visitor.expectIncompleteLink();
  });

  // Bug: a file link made with Copy shared link is not listed in Sharing
  // settings until the page is reloaded, so it cannot be revoked (number pending)
  test.skip("[Bug] A revoked link opens nothing, even for the visitor who opened it", async () => {
    const link = await encryptedRooms.copyFileLink(FILE_NAME);
    await visitor.open(link);
    await visitor.expectFile(`${FILE_NAME}.docx`);
    await encryptedRooms.revokeFileLink(FILE_NAME);
    await visitor.open(link);
    await visitor.expectRevoked();
  });

  test("Turning off external links of encrypted rooms stops the links until they are on again", async ({
    page,
  }) => {
    const security = new Security(page);
    const link = await encryptedRooms.copyFileLink(FILE_NAME);

    await test.step("The administrator turns the links off", async () => {
      await security.open();
      await security.setEncryptedRoomLinks(false);
    });

    await test.step("The link stops working and Share is gone", async () => {
      await visitor.open(link);
      await visitor.expectRevoked();
      await encryptedRooms.open();
      await encryptedRooms.openRoom(ROOM);
      await encryptedRooms.unlockOnEntry(passphrases.owner);
      await encryptedRooms.expectNoShareOption(FILE_NAME);
    });

    await test.step("Turned on again, the same link works", async () => {
      await security.open();
      await security.setEncryptedRoomLinks(true);
      await visitor.open(link);
      await visitor.expectFile(`${FILE_NAME}.docx`);
    });
  });

  test("A folder link opens only with its password", async () => {
    await encryptedRooms.createFolder(FOLDER);
    await encryptedRooms.openFolder(FOLDER);
    await encryptedRooms.uploadToEmptyRoom(FILE_PATH);
    await encryptedRooms.expectEncryptedFile(FILE_NAME);
    await encryptedRooms.goBack();
    const { link, password } = await encryptedRooms.createFolderLink(FOLDER);

    await visitor.open(link);
    await visitor.enterPassword(`${password}-wrong`);
    await visitor.expectIncorrectPassword();
    await visitor.enterPassword(password);
    await visitor.expectFolderTitle(FOLDER);
    await visitor.expectOnlyFiles([`${FILE_NAME}.docx`]);
  });

  test("A room link opens only with its password", async () => {
    const { link, password } = await encryptedRooms.createRoomLink();

    await visitor.open(link);
    await visitor.enterPassword(`${password}-wrong`);
    await visitor.expectIncorrectPassword();
    await visitor.enterPassword(password);
    await visitor.expectFolderTitle(ROOM);
    await visitor.expectOnlyFiles([
      `${FILE_NAME}.docx`,
      `${OTHER_FILE_NAME}.docx`,
    ]);
  });
});
