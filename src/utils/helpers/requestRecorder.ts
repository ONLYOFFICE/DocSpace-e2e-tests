import { expect, Page, Request } from "@playwright/test";

type TRecordedRequest = {
  url: string;
  method: string;
  body: string;
  headers: string;
};

// Records what a page sends, to check that a value never leaves the browser
export function recordRequests(page: Page) {
  const requests: TRecordedRequest[] = [];
  const onRequest = (request: Request) =>
    requests.push({
      url: request.url(),
      method: request.method(),
      body: request.postData() ?? "",
      headers: JSON.stringify(request.headers()),
    });
  page.on("request", onRequest);

  return {
    stop() {
      page.off("request", onRequest);
      return requests;
    },
  };
}

// The URL is compared without its fragment: the part after # stays in the
// browser and is never sent
export function expectNoRequestCarries(
  requests: TRecordedRequest[],
  value: string,
) {
  const carrying = requests
    .filter(
      (r) =>
        r.url.split("#")[0].includes(value) ||
        r.body.includes(value) ||
        r.headers.includes(value),
    )
    .map((r) => `${r.method} ${r.url}`);
  expect(carrying, `requests carrying "${value}"`).toEqual([]);
}
