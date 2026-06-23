import { Redirect } from "wouter";
import { authClient } from "../lib/auth";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "var(--bg-root)" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--blue-500)", borderTopColor: "transparent" }} />
          <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>A carregar...</p>
        </div>
      </div>
    );
  }

  if (!session) return <Redirect to="/login" />;
  return <>{children}</>;
}
