import { expect } from "@playwright/test";
import { test } from "@/src/fixtures";
import Services from "@/src/objects/settings/services/services";
import { PaymentApi } from "@/src/api/payment";
import Files from "@/src/objects/files/Files";
import { Backup } from "@/src/objects/settings/backup/Backup";
import { paymentsTab } from "@/src/utils/constants/settings";

const BACKUP_TRANSACTION = /Backup/;
const BACKUP_CHARGE = /Backup.*-US\$10\.00/;

test.describe("Billing: Add-ons - Backup", () => {
  let services: Services;
  let paymentApi: PaymentApi;

  test.beforeEach(async ({ page, api, login }) => {
    paymentApi = new PaymentApi(api.apiRequestContext, api.apisystem);
    await paymentApi.setupPayment();

    services = new Services(page);
    await login.loginToPortal();
    await services.open();
  });

  test("Activate and deactivate backup service", async ({ page }) => {
    await test.step("Activate backup service", async () => {
      const [response] = await Promise.all([
        page.waitForResponse(
          (resp) =>
            resp.request().method() === "POST" &&
            resp.url().includes("/api/2.0/portal/payment/servicestate"),
        ),
        services.backupSwitch.click(),
      ]);
      expect(response.status()).toBe(200);
    });

    await test.step("Deactivate backup service", async () => {
      await services.backupService.click();
      const [response] = await Promise.all([
        page.waitForResponse(
          (resp) =>
            resp.request().method() === "POST" &&
            resp.url().includes("/api/2.0/portal/payment/servicestate"),
        ),
        services.serviceActiveToggle.click(),
      ]);
      expect(response.status()).toBe(200);
    });
  });

  test("Download backup report", async ({ page, api }) => {
    await test.step("Activate backup service", async () => {
      const [response] = await Promise.all([
        page.waitForResponse(
          (resp) =>
            resp.request().method() === "POST" &&
            resp.url().includes("/api/2.0/portal/payment/servicestate"),
        ),
        services.backupSwitch.click(),
      ]);
      expect(response.status()).toBe(200);
    });

    await test.step("Top up wallet to pay for the billed backup", async () => {
      await paymentApi.makeWalletTopUp();
    });

    await test.step("Create paid backup to generate a transaction", async () => {
      const backup = new Backup(page);
      await backup.open();
      // First 2 backups are free on the business plan; the 3rd is billed
      await backup.createBackupInRoom();
      await backup.createAnotherBackupCopy();
      await backup.createAnotherBackupCopy();
    });

    await test.step("Only the billed backup is charged to the wallet", async () => {
      const payments = services.payments;
      await payments.open();
      await payments.openTab(paymentsTab.wallet);
      // 2 free backups are not charged, the 3rd costs US$10
      await payments.expectTransactionCount(BACKUP_TRANSACTION, 1);
      await payments.expectTransactionVisible(BACKUP_CHARGE);
    });

    await test.step("Verify report appears in My Documents", async () => {
      await services.open();
      await services.backupService.click();
      await services.downloadReport();
      const files = new Files(page, api.portalDomain);
      await files.open();
      await files.filesTable.expectItemVisible(/report/i);
    });
  });
});

test.describe("Billing: Add-ons - Disk storage", () => {
  let services: Services;
  let paymentApi: PaymentApi;

  test.beforeEach(async ({ page, api, login }) => {
    paymentApi = new PaymentApi(api.apiRequestContext, api.apisystem);
    await paymentApi.setupPayment();
    await paymentApi.makeWalletTopUp();

    services = new Services(page);
    await login.loginToPortal();
    await services.open();
    await services.payments.linkPaymentMethod();
    await services.open();
  });

  test("Activate and deactivate disk storage service", async ({ page }) => {
    await test.step("Activate disk storage service", async () => {
      await services.subscribeToDiskStorage("200");
      await services.checkCurrentSubscriptionVisible();
    });

    await test.step("Deactivate disk storage service", async () => {
      await services.diskStorageSettingsIcon.click();
      await services.cancelSubscriptionMenuItem.click();
      const [response] = await Promise.all([
        page.waitForResponse(
          (resp) =>
            resp.request().method() === "GET" &&
            resp.url().includes("/api/2.0/portal/tariff"),
        ),
        services.diskStorageCancelOkButton.click(),
      ]);
      expect(response.status()).toBe(200);
      await services.checkCancellationScheduled();
    });
  });

  test("Edit disk storage subscription", async ({ page }) => {
    await test.step("Activate disk storage service", async () => {
      await services.subscribeToDiskStorage("200");
    });

    await test.step("Edit subscription", async () => {
      await services.diskStorageSettingsIcon.click();
      await services.editSubscriptionMenuItem.click();
      await services.fillDiskStorageAmount("300");
      const [response] = await Promise.all([
        page.waitForResponse(
          (resp) =>
            resp.request().method() === "PUT" &&
            resp.url().includes("/api/2.0/portal/payment/updatewallet"),
        ),
        services.buyButton.click(),
      ]);
      expect(response.status()).toBe(200);
      await services.checkDiskStorageSubscriptionSize("300");
    });
  });

  test("Download disk storage report", async ({ page, api }) => {
    await test.step("Activate disk storage service", async () => {
      await services.subscribeToDiskStorage("200");
    });

    await test.step("Verify report appears in My Documents", async () => {
      await services.downloadReport();
      const files = new Files(page, api.portalDomain);
      await files.open();
      await files.filesTable.expectItemVisible(/report/i);
    });
  });
});

test.describe("Billing: Add-ons - AI features, AI search, Docs Connect", () => {
  let services: Services;

  test.beforeEach(async ({ page, api, login }) => {
    const paymentApi = new PaymentApi(api.apiRequestContext, api.apisystem);
    await paymentApi.setupPayment();
    await paymentApi.makeWalletTopUp();

    services = new Services(page);
    await login.loginToPortal();
    await services.open();
  });

  test("Enable and disable AI features", async () => {
    await test.step("Enable AI features", async () => {
      await services.switchAddon("aitools", true);
      await services.expectAddonEnabled("aitools", true);
    });

    await test.step("Disable AI features", async () => {
      await services.switchAddon("aitools", false);
      await services.expectAddonEnabled("aitools", false);
    });
  });

  test("AI search activates AI features and can be disabled", async () => {
    await test.step("Enabling AI search asks to activate AI features first", async () => {
      await services.addonToggle("aisearch").click();
      await services.activateAiFeaturesForAiSearch();
    });

    await test.step("Both AI features and AI search are enabled", async () => {
      await services.open();
      await services.expectAddonEnabled("aitools", true);
      await services.expectAddonEnabled("aisearch", true);
    });

    await test.step("Disable AI search", async () => {
      await services.switchAddon("aisearch", false);
      await services.expectAddonEnabled("aisearch", false);
      await services.expectAddonEnabled("aitools", true);
    });
  });

  test("Docs Connect free trial starts and cannot be turned off", async () => {
    await test.step("Start the free 30-day trial", async () => {
      await services.startDocsConnectTrial();
    });

    await test.step("Add-ons show the trial as active and locked", async () => {
      await services.open();
      // The "30-day" trial actually runs one month (to the same date next
      // month), so it is 28-31 days depending on the month.
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const trialEnd = new Date(today);
      trialEnd.setMonth(trialEnd.getMonth() + 1);
      const daysLeft = Math.round(
        (trialEnd.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
      );
      await services.expectDocsConnectTrialActive(daysLeft);
    });
  });
});
