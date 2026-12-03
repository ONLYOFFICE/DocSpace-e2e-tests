import { expect } from "@playwright/test";
import { test } from "@/src/fixtures";
import PluginSDK from "@/src/objects/settings/developerTools/PluginSDK";
import { Integration } from "@/src/objects/settings/integration/Integration";
import { Plugins } from "@/src/objects/settings/integration/Plugins";
import { systemPlugins } from "@/src/utils/constants/plugins";
import { integrationTabs } from "@/src/utils/constants/settings";

// Sample repositories are linked from Settings > Integration > Plugins
const SAMPLE_REPOS = [
  { name: systemPlugins.zipArchives, url: /docspace-plugins.*archives/ },
  { name: systemPlugins.speechToText, url: /docspace-plugins.*speech-to-text/ },
  { name: systemPlugins.pdfConverter, url: /docspace-plugins.*pdf-converter/ },
  { name: systemPlugins.markdown, url: /docspace-plugins.*markdown/ },
  { name: systemPlugins.imageEditor, url: /docspace-plugins.*image-editor/ },
  { name: systemPlugins.drawIo, url: /docspace-plugins.*draw/ },
  { name: systemPlugins.codemirror, url: /docspace-plugins.*codemirror/ },
];

test.describe("Plugin SDK tests", () => {
  let pluginSDK: PluginSDK;

  test.beforeEach(async ({ page, login }) => {
    pluginSDK = new PluginSDK(page);

    await login.loginToPortal();
    await pluginSDK.open();
  });

  test("Read Instructions and plugin repository links", async ({ page }) => {
    const integration = new Integration(page);
    const plugins = new Plugins(page);

    await test.step("Read instructions opens the Plugin SDK docs", async () => {
      await pluginSDK.checkPluginsLoaded();
      const instructionsPromise = page.waitForEvent("popup", {
        timeout: 30000,
      });
      await pluginSDK.readInstructionsButton.click();
      const instructionsPage = await instructionsPromise;
      await expect(instructionsPage).toHaveURL(/plugins-sdk/);
      await instructionsPage.close();
    });

    await test.step("Open the plugin samples in Integration", async () => {
      await integration.open();
      await integration.openTab(integrationTabs.plugins);
      await plugins.checkSamplesLoaded();
    });

    for (const sample of SAMPLE_REPOS) {
      await test.step(`${sample.name}: Go to repository`, async () => {
        const repo = await plugins.openRepository(sample.name);
        await expect(repo).toHaveURL(sample.url);
        await repo.close();
      });
    }

    await test.step("Go to Plugin SDK opens the plugin list", async () => {
      await plugins.goToPluginSdk();
      await pluginSDK.checkPluginsLoaded();
    });
  });
});
