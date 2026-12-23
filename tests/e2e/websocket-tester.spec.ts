import { expect, test, type Page, type WebSocketRoute } from "@playwright/test";

const path = "/tools/websocket-tester";
const endpointA = "wss://a.example.test/echo?token=ws-fixture-token";
const endpointB = "wss://b.example.test/echo";

async function mockServer(page: Page, endpoint: string) {
  const connections: WebSocketRoute[] = [];
  const frames: string[] = [];
  // 仅接管测试地址，保留 Next.js 开发服务器自己的 WebSocket。
  await page.routeWebSocket(
    url => url.href === endpoint,
    socket => {
      connections.push(socket);
      socket.onMessage(data => frames.push(data.toString()));
    }
  );
  return { connections, frames };
}

async function connect(page: Page, endpoint: string) {
  await page.getByLabel("服务器地址", { exact: true }).fill(endpoint);
  await page.getByRole("button", { name: "连接", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "断开", exact: true })
  ).toBeEnabled();
}

test.beforeEach(async ({ page }) => {
  await page.route(
    /^https:\/\/(umami\.loongtales\.com|challenges\.cloudflare\.com)\//,
    route => route.abort()
  );
});

test("收发原文与 JSON，支持检索、复制、回填与确认清空", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const server = await mockServer(page, endpointA);
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: "WebSocket 调试器", level: 1 })
  ).toBeVisible();
  const editor = page.getByLabel("消息正文", { exact: true });
  const history = page.getByRole("region", { name: "消息记录" });
  const rows = history.getByRole("listitem");
  await connect(page, endpointA);
  const text = "你好，WebSocket 👋";
  await editor.fill(text);
  await editor.press("Control+Enter");
  await expect.poll(() => server.frames).toEqual([text]);

  const reply = "<b>服务器推送</b>";
  server.connections[0].send(reply);
  await expect(rows.filter({ hasText: reply })).toBeVisible();
  await expect(history.locator("b")).toHaveCount(0);
  await page.getByRole("tab", { name: "JSON", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "JSON" })).toBeVisible();
  await editor.fill("{invalid");
  await page.getByRole("button", { name: "发送消息", exact: true }).click();
  await expect(editor).toHaveAttribute("aria-invalid", "true");
  expect(server.frames).toEqual([text]);
  const json = '{"type":"hello","data":[1,2]}';
  await editor.fill(json);
  await page.getByRole("button", { name: "格式化 JSON", exact: true }).click();
  const formatted = JSON.stringify(JSON.parse(json), null, 2);
  await expect(editor).toHaveValue(formatted);
  await page.getByRole("button", { name: "发送消息", exact: true }).click();
  await expect.poll(() => server.frames).toEqual([text, formatted]);
  const response = '{"response":"hello","code":200}';
  server.connections[0].send(response);

  const search = history.getByLabel("搜索消息", { exact: true });
  await search.fill("response");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText([/hello/]);
  await rows.getByRole("button", { name: "复制原文" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(response);
  await rows.getByRole("button", { name: "填入编辑器" }).click();
  await expect(editor).toHaveValue(response);
  const undo = page.getByRole("button", { name: "撤销", exact: true });
  await undo.click();
  await expect(editor).toHaveValue(formatted);
  await page.getByRole("button", { name: "清空输入" }).click();
  await expect(undo).toBeVisible();
  await editor.fill("new draft");
  await expect(undo).toHaveCount(0);
  await search.clear();
  await expect(rows.filter({ hasText: text })).toBeVisible();
  await history.getByRole("button", { name: "清空记录" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "确认清空" })
    .click();
  await expect(rows).toHaveCount(0);
});

test("无效地址提示后可修正，断开并切换服务不会误发或重发消息", async ({
  page,
}) => {
  const a = await mockServer(page, endpointA);
  const b = await mockServer(page, endpointB);
  await page.goto(path);
  const address = page.getByLabel("服务器地址", { exact: true });
  const editor = page.getByLabel("消息正文", { exact: true });
  const send = page.getByRole("button", { name: "发送消息", exact: true });
  await address.fill("not-a-websocket-url");
  await page.getByRole("button", { name: "连接", exact: true }).click();
  await expect(address).toBeFocused();
  await expect(address).toHaveAttribute("aria-invalid", "true");
  await connect(page, endpointA);
  await expect(address).not.toBeEditable();
  await editor.fill("only-a");
  await send.click();
  await expect.poll(() => a.frames).toEqual(["only-a"]);
  await page.getByRole("button", { name: "断开", exact: true }).click();
  await expect(address).toBeEditable();
  await expect(send).toBeDisabled();
  await connect(page, endpointB);
  await editor.fill("only-b");
  await send.click();
  await expect.poll(() => b.frames).toEqual(["only-b"]);
  expect(a.frames).toEqual(["only-a"]);
  await b.connections[0].close({ code: 1000, reason: "finished-b" });
  await expect(page.locator("#main-content")).toContainText("finished-b");
  await expect(address).toBeEditable();
  await address.fill(endpointA);
  await expect(
    page.getByRole("status").filter({ hasText: "未连接" })
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "消息记录" })).toContainText(
    "finished-b"
  );
});

test("首次连接前更换目标，不携带原目标的子协议或自动心跳", async ({ page }) => {
  const other = await mockServer(page, endpointB);
  await page.clock.install();
  await page.goto(path);
  await page.getByLabel("服务器地址", { exact: true }).fill(endpointA);
  const settings = page.getByRole("button", { name: "高级设置" });
  await settings.click();
  const protocols = page.getByLabel("子协议（可选）");
  await protocols.fill("a-only");
  const heartbeat = page.getByRole("switch", { name: "自动心跳" });
  await heartbeat.click();
  await page.getByLabel("心跳内容").fill("a-heartbeat");
  await settings.click();
  await connect(page, endpointB);
  await settings.click();
  await expect(protocols).toHaveValue("");
  await expect(heartbeat).not.toBeChecked();
  await page.clock.fastForward(31_000);
  expect(other.frames).toEqual([]);
});

test("页面恢复时同步最后一批记录，原连接不会自行重启", async ({ page }) => {
  const server = await mockServer(page, endpointA);
  await page.goto(path);
  await connect(page, endpointA);
  await page.getByLabel("消息正文").fill("last-before-pagehide");
  // 在同一任务内发送并模拟页面切换，确保批量刷新还没执行。
  await page
    .getByRole("button", { name: "发送消息", exact: true })
    .evaluate(button => {
      (button as HTMLButtonElement).click();
      window.dispatchEvent(
        new PageTransitionEvent("pagehide", { persisted: true })
      );
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true })
      );
    });
  await expect(page.getByRole("region", { name: "消息记录" })).toContainText(
    "last-before-pagehide"
  );
  await expect(
    page.getByRole("button", { name: "连接", exact: true })
  ).toBeEnabled();
  expect(server.connections).toHaveLength(1);
});

test("心跳仅发给用户指定的服务，主动断开后不重连，调试数据不写入站点存储或 HTTP 请求", async ({
  page,
}) => {
  const server = await mockServer(page, endpointA);
  const other = await mockServer(page, endpointB);
  const requests: string[] = [];
  page.on("request", request =>
    requests.push(
      request.url(),
      JSON.stringify(request.headers()),
      request.postData() ?? ""
    )
  );
  await page.clock.install();
  await page.goto(path);
  await page.getByRole("button", { name: "高级设置" }).click();
  await page.getByRole("switch", { name: "自动心跳" }).click();
  const heartbeat = "ws-fixture-heartbeat";
  await page.getByLabel("心跳内容", { exact: true }).fill(heartbeat);
  await page.getByLabel("心跳间隔（秒）", { exact: true }).fill("1");
  await page.getByRole("switch", { name: "自动重连" }).click();
  expect(server.connections).toHaveLength(0);
  await connect(page, endpointA);
  await page.clock.fastForward(1100);
  await expect.poll(() => server.frames).toContain(heartbeat);
  const outgoing = "ws-fixture-message";
  await page.getByLabel("消息正文", { exact: true }).fill(outgoing);
  await page.getByRole("button", { name: "发送消息", exact: true }).click();
  await expect.poll(() => server.frames).toContain(outgoing);
  server.connections[0].send("ws-fixture-reply");
  const history = page.getByRole("region", { name: "消息记录" });
  await expect(history).toContainText("ws-fixture-reply");
  await expect(page.locator("#main-content")).not.toContainText(
    "ws-fixture-token"
  );
  await expect(page.getByLabel("服务器地址", { exact: true })).toHaveValue(
    "wss://a.example.test/echo?…"
  );
  await page.getByRole("button", { name: "断开", exact: true }).click();
  await expect(page.getByLabel("服务器地址", { exact: true })).toBeEditable();
  const count = server.frames.length;
  await page.clock.fastForward(45_000);
  expect(server.connections).toHaveLength(1);
  expect(server.frames).toHaveLength(count);
  await connect(page, endpointB);
  await expect(
    page.getByRole("switch", { name: "自动心跳" })
  ).not.toBeChecked();
  await expect(
    page.getByRole("switch", { name: "自动重连" })
  ).not.toBeChecked();
  await page.clock.fastForward(5000);
  expect(other.frames).toEqual([]);
  const storage = await page.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage, document.cookie])
  );
  for (const output of [page.url(), storage, ...requests]) {
    expect(output).not.toMatch(/ws-fixture-|a\.example\.test/);
  }
  await page.reload();
  await expect(page.getByLabel("服务器地址", { exact: true })).toHaveValue("");
  await expect(history).not.toContainText("ws-fixture-");
});

test("暂停自动滚动时保持阅读位置，恢复后展示最新记录", async ({ page }) => {
  const server = await mockServer(page, endpointA);
  await page.goto(path);
  await connect(page, endpointA);
  const history = page.getByRole("region", { name: "消息记录" });
  const rows = history.getByRole("listitem");
  const socket = server.connections[0];
  for (let n = 0; n < 55; n++) socket.send("event-" + n);
  await expect(rows.last()).toContainText("event-54");
  await expect(rows).toHaveCount(50);
  await history.getByRole("switch", { name: "自动滚动" }).click();
  socket.send("event-55");
  const latest = history.getByRole("button", { name: /跳至最新/ });
  await expect(latest).toContainText("+1");
  await expect(rows.last()).toContainText("event-54");
  await history.getByRole("button", { name: "加载更早的记录" }).click();
  await expect(rows.filter({ hasText: /event-0$/ })).toHaveCount(1);
  await latest.click();
  await expect(rows.last()).toContainText("event-55");
});

test("达到重连上限后停止，恢复期间不会重发业务消息", async ({ page }) => {
  const server = await mockServer(page, endpointA);
  await page.clock.install();
  await page.goto(path);
  await page.getByRole("button", { name: "高级设置" }).click();
  await page.getByRole("switch", { name: "自动重连" }).click();
  await page.getByLabel("最大重连次数").fill("1");
  await connect(page, endpointA);
  const editor = page.getByLabel("消息正文");
  await editor.fill("once");
  await editor.press("Control+Enter");
  await expect.poll(() => server.frames).toEqual(["once"]);
  const stop = page.getByRole("button", { name: "停止重连" });
  await server.connections[0].close({ code: 1012, reason: "restart" });
  await expect(stop).toBeVisible();
  await page.clock.fastForward(1100);
  await expect(
    page.getByRole("button", { name: "断开", exact: true })
  ).toBeEnabled();
  await server.connections[1].close({ code: 1012, reason: "again" });
  await expect(
    page.getByRole("button", { name: "连接", exact: true })
  ).toBeEnabled();
  await page.clock.fastForward(30000);
  expect(server.connections).toHaveLength(2);
  expect(server.frames).toEqual(["once"]);
});

for (const theme of ["light", "dark"]) {
  test(`英文移动端 ${theme} 主题长消息不撑破工作区`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(
      value => localStorage.setItem("theme", value),
      theme
    );
    const server = await mockServer(page, endpointB);
    await page.goto(`/en${path}`);
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    await expect(
      page.getByRole("heading", { name: "WebSocket Tester", level: 1 })
    ).toBeVisible();
    await page.getByLabel("Server URL", { exact: true }).fill(endpointB);
    await page.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Disconnect", exact: true })
    ).toBeEnabled();
    const message = "a".repeat(420);
    server.connections[0].send(message);
    const history = page.getByRole("region", { name: "Message history" });
    await expect(history).toContainText(message);
    for (const section of [page.locator("#main-content"), history]) {
      expect(
        await section.evaluate(el => el.scrollWidth <= el.clientWidth)
      ).toBe(true);
    }
  });
}
