import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { useState } from "react";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const sidebarWidth = collapsed ? 60 : 240;

  // We detect collapsed by watching sidebar state separately
  // For simplicity, just use fixed 240
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-root)" }}>
      <Sidebar />
      <Header title={title} subtitle={subtitle} sidebarWidth={240} />
      <main
        style={{
          marginLeft: "240px",
          paddingTop: "64px",
          minHeight: "100vh",
        }}
      >
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
