import { Page } from "@playwright/test";
import API from "@/src/api";
import { PaymentApi } from "@/src/api/payment";
import { ApiSDK } from "@/src/services";
import Login from "@/src/objects/common/Login";
import PluginSDK from "@/src/objects/settings/developerTools/PluginSDK";
import { TSystemPlugin } from "@/src/utils/constants/plugins";

type TPluginSetup = {
  page: Page;
  api: API;
  apiSdk: ApiSDK;
  login: Login;
  plugin: TSystemPlugin;
  // Uploaded to the owner's My Documents over the API, before the login
  files?: string[];
  // Runs on the Plugin SDK page after the plugin is enabled (e.g. enter an API key)
  configure?: (pluginSdk: PluginSDK) => Promise<void>;
};

// Shared precondition of the plugin specs: a paid portal, the test files in
// My Documents and the plugin turned on in Developer Tools > Plugin SDK.
export async function setupPlugin({
  page,
  api,
  apiSdk,
  login,
  plugin,
  files = [],
  configure,
}: TPluginSetup) {
  await new PaymentApi(api.apiRequestContext, api.apisystem).setupPayment();

  for (const file of files) {
    await apiSdk.files.uploadToMyDocuments("owner", file);
  }

  await login.loginToPortal();

  const pluginSdk = new PluginSDK(page);
  await pluginSdk.open();
  await pluginSdk.enablePlugin(plugin);
  if (configure) {
    await configure(pluginSdk);
  }
}
