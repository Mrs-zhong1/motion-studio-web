import type { Metadata } from "next";
import { LenisProvider } from "@/lib/motion/LenisProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Motion Studio — 交互动效网页工坊",
  description:
    "可视化自由白板编辑、实时动效与着色器组件库，一键导出独立可运行网页。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased selection:bg-sky-400/30 selection:text-white">
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
