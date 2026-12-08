import HalamanDashboard from "./dashboard-client";

// Dashboard butuh token dari localStorage (client-only), jadi navigasinya
// memang menunggu hydration — bukan kandidat instant navigation.
export const instant = false;

export default function Page() {
  return <HalamanDashboard />;
}
