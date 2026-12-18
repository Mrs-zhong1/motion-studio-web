import type { Metadata } from "next";
import { LenisProvider } from "@/lib/motion/LenisProvider";
import { MagneticCursor } from "@/lib/motion/MagneticCursor";
import "./globals.css";

export const metadata: Metadata = {
  title: "Motion Studio V2 — 零门槛大师级动效网页创作平台",
  description:
    "专为中文排版与国内落地打造的 Awwwards 级动效组件实验室、旗舰整站模板与零构建双轨输出引擎。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased selection:bg-sky-400/30 selection:text-white">
        <LenisProvider>
          <MagneticCursor />
          {children}
        </LenisProvider>
      </body>
    </html>
  );
}
