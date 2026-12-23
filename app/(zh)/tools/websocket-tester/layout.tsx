import type { Metadata } from "next";
import { ToolPageSeo } from "@/components/tool-page-seo";
import { buildToolMetadata } from "@/lib/seo";

const path = "/tools/websocket-tester";

export const metadata: Metadata = buildToolMetadata(path);

export default function WebSocketTesterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ToolPageSeo path={path}>{children}</ToolPageSeo>;
}
