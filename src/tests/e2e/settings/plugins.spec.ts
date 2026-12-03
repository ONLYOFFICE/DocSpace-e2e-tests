import { PaymentApi } from "@/src/api/payment";
import { expect } from "@playwright/test";
import { test } from "@/src/fixtures";
import PluginSDK from "@/src/objects/settings/developerTools/PluginSDK";
import Files from "@/src/objects/files/Files";
import { WorkspaceApp } from "@/src/objects/plugins/WorkspaceApp";
import {
  systemPlugins,
  workspaceAppPlugins,
} from "@/src/utils/constants/plugins";
import { samplePluginZip } from "@/src/utils/constants/settings";

const PLUGIN_REPO =
  "https://github.com/ONLYOFFICE/docspace-plugins/tree/master";
const PLUGIN_GROUP = "Sales";

test.describe("Integration tests - Plugins", () => {
  let paymentApi: PaymentApi;
  let pluginSdk: PluginSDK;

  test.beforeEach(async ({ page, api, login }) => {
    paymentApi = new PaymentApi(api.apiRequestContext, api.apisystem);
    await paymentApi.setupPayment();

    pluginSdk = new PluginSDK(page);

    await login.loginToPortal();
    await pluginSdk.open();
  });

  test("Markdown: repository link in Info and enable/disable", async () => {
    await test.step("Go to repository in Info opens the plugin repo", async () => {
      await pluginSdk.openPluginInfo(systemPlugins.markdown);
      const repo = await pluginSdk.openRepositoryFromInfo();
      await repo.waitForURL(`${PLUGIN_REPO}/markdown`);
      await repo.close();
      await pluginSdk.closePluginInfo();
    });

    await test.step("Enable then disable", async () => {
      await pluginSdk.enablePlugin(systemPlugins.markdown);
      await pluginSdk.disablePlugin(systemPlugins.markdown);
    });
  });

  test("Draw.io: repository link in Info, settings and enable/disable", async () => {
    await test.step("Go to repository in Info opens the plugin repo", async () => {
      await pluginSdk.openPluginInfo(systemPlugins.drawIo);
      const repo = await pluginSdk.openRepositoryFromInfo();
      await repo.waitForURL(`${PLUGIN_REPO}/draw.io`);
      await repo.close();
      await pluginSdk.closePluginInfo();
    });

    await test.step("Enable", async () => {
      await pluginSdk.enablePlugin(systemPlugins.drawIo);
    });

    // Settings are in the menu of an enabled plugin only
    await test.step("Change plugin settings", async () => {
      await pluginSdk.openPluginSettings(systemPlugins.drawIo);
      await pluginSdk.changeDrawIoSettings();
      await pluginSdk.closePluginSettings();
    });

    await test.step("Disable", async () => {
      await pluginSdk.disablePlugin(systemPlugins.drawIo);
    });
  });

  test("Speech to text: repository link in Info, key and enable/disable", async () => {
    await test.step("Go to repository in Info opens the plugin repo", async () => {
      await pluginSdk.openPluginInfo(systemPlugins.speechToText);
      const repo = await pluginSdk.openRepositoryFromInfo();
      await repo.waitForURL(`${PLUGIN_REPO}/speech-to-text`);
      await repo.close();
      await pluginSdk.closePluginInfo();
    });

    await test.step("Enable", async () => {
      await pluginSdk.enablePlugin(systemPlugins.speechToText);
    });

    // Settings are in the menu of an enabled plugin only
    await test.step("Add API key", async () => {
      await pluginSdk.openPluginSettings(systemPlugins.speechToText);
      await pluginSdk.fillSpeechToTextToken();
      await pluginSdk.closePluginSettings();
    });

    await test.step("Disable", async () => {
      await pluginSdk.disablePlugin(systemPlugins.speechToText);
    });
  });

  test("PDF converter: repository link in Info, key and enable/disable", async () => {
    await test.step("Go to repository in Info opens the plugin repo", async () => {
      await pluginSdk.openPluginInfo(systemPlugins.pdfConverter);
      const repo = await pluginSdk.openRepositoryFromInfo();
      await repo.waitForURL(`${PLUGIN_REPO}/pdf-converter`);
      await repo.close();
      await pluginSdk.closePluginInfo();
    });

    await test.step("Enable", async () => {
      await pluginSdk.enablePlugin(systemPlugins.pdfConverter);
    });

    // Settings are in the menu of an enabled plugin only
    await test.step("Add API key", async () => {
      await pluginSdk.openPluginSettings(systemPlugins.pdfConverter);
      await pluginSdk.fillPdfConverterToken();
      await pluginSdk.closePluginSettings();
    });

    await test.step("Disable", async () => {
      await pluginSdk.disablePlugin(systemPlugins.pdfConverter);
    });
  });

  test("Enabling a plugin surfaces it in the Actions menu", async ({
    page,
    api,
  }) => {
    const files = new Files(page, api.portalDomain);

    await test.step("Enable the Draw.io plugin", async () => {
      await pluginSdk.enablePlugin(systemPlugins.drawIo);
    });

    await test.step("Plugin appears under the My Documents Actions menu", async () => {
      await files.open();
      await files.filesNavigation.openCreateDropdown();
      await expect(page.locator("#actions_more-plugins")).toBeVisible();
    });
  });

  // No cache warning any more: the script URL hash now holds the upload time,
  // so the same version is loaded fresh
  test("Re-upload of the same plugin version loads it again", async () => {
    await test.step("Upload plugin first time", async () => {
      await pluginSdk.uploadPluginAndWait(samplePluginZip.path);
      await expect(pluginSdk.pluginRow(samplePluginZip.name)).toBeVisible();
    });

    await test.step("Upload same plugin version again", async () => {
      await pluginSdk.uploadPluginAndWait(samplePluginZip.path);
      await expect(pluginSdk.pluginRow(samplePluginZip.name)).toHaveCount(1);
    });
  });

  test("Restricted access shows Deals only to the listed people and group members", async ({
    page,
    api,
    apiSdk,
    login,
  }) => {
    test.setTimeout(300000);
    const workspaceApp = new WorkspaceApp(page, api.portalDomain);
    const plugin = workspaceAppPlugins.sample;

    const groupMember = await apiSdk.profiles.addMemberWithId("owner", "User");
    // A plain name: the plugin shows names as the API returns them, HTML-encoded
    const listedUser = await apiSdk.profiles.addMemberWithId("owner", "User", {
      firstName: "Listed",
      lastName: "Person",
    });
    const outsider = await apiSdk.profiles.addMemberWithId("owner", "User");
    await apiSdk.groups.create("owner", PLUGIN_GROUP, [groupMember.userId]);
    const listedName = `${listedUser.userData.firstName} ${listedUser.userData.lastName}`;

    await test.step("Restrict Deals to the group and one person", async () => {
      await pluginSdk.uploadPluginAndWait(plugin.path);
      await pluginSdk.openPluginSettings(plugin.name);
      await pluginSdk.restrictPluginAccess({
        groups: [PLUGIN_GROUP],
        people: [listedName],
      });
    });

    await test.step("The owner is not listed and loses the card and widget", async () => {
      await workspaceApp.expectOnHome(plugin, { card: false, widget: false });
    });

    await test.step("A group member sees the entry, card and widget", async () => {
      await login.logout();
      await login.loginWithCredentials(
        groupMember.userData.email,
        groupMember.userData.password,
      );
      await workspaceApp.expectEntryInFiles(plugin, true);
      await workspaceApp.expectOnHome(plugin, { card: true, widget: true });
    });

    await test.step("The listed person sees the card and widget", async () => {
      await login.logout();
      await login.loginWithCredentials(
        listedUser.userData.email,
        listedUser.userData.password,
      );
      await workspaceApp.expectOnHome(plugin, { card: true, widget: true });
    });

    await test.step("Anyone else sees neither and the direct link leads Home", async () => {
      await login.logout();
      await login.loginWithCredentials(
        outsider.userData.email,
        outsider.userData.password,
      );
      await workspaceApp.expectOnHome(plugin, { card: false, widget: false });
      await workspaceApp.expectPageClosed(plugin);
    });
  });

  test("The card follows the section of its entry, the widget its own roles", async ({
    page,
    api,
    apiSdk,
    login,
  }) => {
    test.setTimeout(240000);
    const workspaceApp = new WorkspaceApp(page, api.portalDomain);
    // Entry in Settings only, widget for the owner and admins
    const plugin = workspaceAppPlugins.settingsOnly;
    const user = await apiSdk.profiles.addMemberWithId("owner", "User");

    await test.step("The owner finds the entry in Settings, not in Files", async () => {
      await pluginSdk.uploadPluginAndWait(plugin.path);
      await workspaceApp.expectEntryInSettingsSidebar(plugin);
      await workspaceApp.expectEntryInFiles(plugin, false);
    });

    await test.step("The owner's card opens the plugin page in Settings", async () => {
      await workspaceApp.expectOnHome(plugin, { card: true, widget: true });
      await workspaceApp.openFromCard(plugin);
    });

    await test.step("A user cannot open Settings, so has neither card nor widget", async () => {
      await login.logout();
      await login.loginWithCredentials(
        user.userData.email,
        user.userData.password,
      );
      await workspaceApp.expectOnHome(plugin, { card: false, widget: false });
    });
  });
});
