import { Bell, Search } from "lucide-react";
import { authClient } from "../lib/auth";
import { useState } from "react";

interface HeaderProps {
  title: string;
  subtitle?: string;
  sidebarWidth: number;
}

export function Header({ title, subtitle, sidebarWidth }: HeaderProps) {
  const { data: session } = authClient.useSession();
  const [search, setSearch] = useState("");

  const initials = session?.user?.name
    ? session.user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "U";

  return (
    <header
      className="fixed top-0 right-0 z-20 flex items-center justify-between px-6"
      style={{
        left: sidebarWidth,
        height: "64px",
        background: "rgba(7, 11, 20, 0.85)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)",
        transition: "left 0.3s",
      }}
    >
      {/* Left */}
      <div>
        <h1 style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: "18px", color: "#F1F5F9", margin: 0, lineHeight: 1.2 }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>{subtitle}</p>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar..."
            style={{
              paddingLeft: "34px",
              paddingRight: "12px",
              width: "220px",
              height: "36px",
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              color: "var(--text-primary)",
              fontSize: "13px",
            }}
          />
        </div>

        {/* Notifications */}
        <button
          className="relative flex items-center justify-center rounded-lg"
          style={{ width: 36, height: 36, background: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer" }}
        >
          <Bell size={15} style={{ color: "var(--text-secondary)" }} />
          <span
            className="absolute top-1 right-1 rounded-full"
            style={{ width: 7, height: 7, background: "var(--orange-500)" }}
          />
        </button>

        {/* Avatar */}
        <div
          className="flex items-center justify-center rounded-full cursor-pointer font-semibold"
          style={{
            width: 36,
            height: 36,
            background: "linear-gradient(135deg, var(--blue-600), var(--blue-500))",
            color: "#fff",
            fontSize: "12px",
            fontFamily: "Poppins",
            flexShrink: 0,
          }}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
