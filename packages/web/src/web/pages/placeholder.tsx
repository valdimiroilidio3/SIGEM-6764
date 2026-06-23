import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6"
        style={{ background: "rgba(29,78,216,0.15)", border: "1px solid rgba(29,78,216,0.3)" }}
      >
        <Construction size={36} style={{ color: "#1D4ED8" }} />
      </div>
      <h1
        className="text-3xl font-bold mb-3"
        style={{ fontFamily: "Poppins, sans-serif", color: "#F9FAFB" }}
      >
        {title}
      </h1>
      <p className="text-base max-w-md" style={{ color: "#6B7280" }}>
        {description || "Este módulo está em desenvolvimento. Estará disponível em breve."}
      </p>
      <div
        className="mt-8 px-6 py-2 rounded-full text-sm font-medium"
        style={{
          background: "rgba(249,115,22,0.1)",
          border: "1px solid rgba(249,115,22,0.3)",
          color: "#F97316",
          fontFamily: "Inter, sans-serif",
        }}
      >
        Em construção
      </div>
    </div>
  );
}
