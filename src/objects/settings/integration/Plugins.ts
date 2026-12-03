import { expect, Page, Locator } from "@playwright/test";
import BasePage from "../../common/BasePage";

const PLUGIN_SDK_PAGE_BUTTON = "plugin_sdk_page_button";

// Settings > Integration > Plugins: the plugin samples with their GitHub
// repositories and a way to the Plugin SDK, where plugins are managed
export class Plugins extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  sample(name: string): Locator {
    return this.page.getByTestId(`plugin_sample_${name}`);
  }

  repoButton(name: string): Locator {
    return this.page.getByTestId(`${name}_go_to_repo_button`);
  }

  async checkSamplesLoaded() {
    await expect(
      this.page.locator('[data-testid^="plugin_sample_"]').first(),
    ).toBeVisible();
  }

  async openRepository(name: string) {
    const popup = this.page.waitForEvent("popup", { timeout: 30000 });
    await this.repoButton(name).click();
    return popup;
  }

  async goToPluginSdk() {
    await this.page.getByTestId(PLUGIN_SDK_PAGE_BUTTON).click();
    await expect(this.page).toHaveURL(/\/developer-tools\/plugin-sdk/);
  }
}
