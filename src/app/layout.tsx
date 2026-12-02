import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = { title: '吃啥', description: '选择预算和距离，帮你决定下一顿。' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#62b7f5', colorScheme: 'light' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
