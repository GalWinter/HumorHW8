import { requireAdmin } from "@/lib/auth";
import Navbar from "@/components/Navbar";

export default async function FlavorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireAdmin();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        profile={{
          id: profile.id,
          display_name: profile.first_name
            ? `${profile.first_name} ${profile.last_name || ""}`.trim()
            : undefined,
          email: profile.email,
        }}
      />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
