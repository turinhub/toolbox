import type { Metadata } from "next";
import { ToolPageSeo } from "@/components/tool-page-seo";
import { englishLocale } from "@/i18n/config";
import { buildToolMetadata } from "@/lib/seo";

const path = "/tools/websocket-tester";

export const metadata: Metadata = buildToolMetadata(path, englishLocale);

export default function WebSocketTesterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToolPageSeo path={path} locale={englishLocale}>
      {children}
    </ToolPageSeo>
  );
}
