import { expect, test } from "@playwright/test";
import { once } from "node:events";
import { createServer, type Socket } from "node:net";
import { createInterface } from "node:readline";
import { parseList } from "basic-ftp";
import { testFtpServerConnection } from "@/app/(zh)/tools/ftp-checker/actions";
import {
  connectFtp,
  convertFtpFileInfo,
  getFtpAccessOptions,
} from "@/app/(zh)/tools/ftp-checker/server";

test("显式和隐式 FTPS 默认校验证书，只有主动跳过时才关闭", () => {
  const config = {
    protocol: "ftps" as const,
    host: "ftp.example.test",
    port: 21,
    username: "tester",
    password: "valid",
  };
  expect(getFtpAccessOptions(config)).toMatchObject({
    secure: true,
    secureOptions: { rejectUnauthorized: true },
  });
  expect(
    getFtpAccessOptions({ ...config, skipCertVerify: true })
  ).toMatchObject({
    secure: true,
    secureOptions: { rejectUnauthorized: false },
  });
  expect(
    getFtpAccessOptions({
      ...config,
      port: 990,
      ftpsMode: "implicit",
      skipCertVerify: false,
    })
  ).toMatchObject({
    secure: "implicit",
    secureOptions: { rejectUnauthorized: true },
  });
  const plain = getFtpAccessOptions({ ...config, protocol: "ftp" });
  expect(plain.secure).toBe(false);
  expect(plain.secureOptions).toBeUndefined();
});

test("FTP 拒绝含换行的密码且不泄露凭据，认证失败后释放连接并可重连", async () => {
  const host = "127.0.0.1";
  const sockets = new Set<Socket>();
  let passwordCommands = 0;
  const server = createServer(socket => {
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
    socket.write("220 Ready\r\n");
    createInterface({ input: socket, crlfDelay: Infinity }).on("line", line => {
      if (line.startsWith("USER ")) {
        socket.write("331 Password required\r\n");
      } else if (line.startsWith("PASS ")) {
        passwordCommands++;
        socket.write(line === "PASS valid" ? "230 OK\r\n" : "530 Denied\r\n");
      } else if (line === "QUIT") {
        socket.end();
      } else {
        socket.write("200 OK\r\n");
      }
    });
  });
  server.listen(0, host);
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("缺少 FTP 端口");
    const config = {
      protocol: "ftp" as const,
      host,
      port: address.port,
      username: "tester",
      timeout: 2000,
    };
    const results = await testFtpServerConnection({
      ...config,
      password: "private-test-value\r\n",
    });
    expect(results).toMatchObject([
      {
        step: "连接与认证",
        status: "error",
        message: expect.stringMatching(/control characters/i),
      },
    ]);
    expect(JSON.stringify(results)).not.toContain("private-test-value");
    expect(passwordCommands).toBe(0);

    await expect(
      connectFtp({ ...config, password: "wrong" })
    ).rejects.toMatchObject({
      code: 530,
    });
    await expect.poll(() => sockets.size).toBe(0);

    const client = await connectFtp({ ...config, password: "valid" });
    client.close();
    expect(passwordCommands).toBe(2);
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test("FTP 解析 MLSD 时忽略未知属性，保留目录和文件元数据", () => {
  const files = parseList(
    [
      "type=dir; docs",
      "type=file;__proto__=ignored;size=42;modify=20261201120000; 示例 文件.txt",
    ].join("\r\n")
  );
  expect(convertFtpFileInfo(files)).toEqual([
    { name: "docs", type: "directory", size: 0, modifiedAt: "" },
    {
      name: "示例 文件.txt",
      type: "file",
      size: 42,
      modifiedAt: "2026-12-01T12:00:00.000Z",
    },
  ]);
});
