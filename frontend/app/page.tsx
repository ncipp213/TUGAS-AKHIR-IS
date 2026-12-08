import HalamanLogin from "./login-client";

// Login butuh akses localStorage (client-only), jadi bukan kandidat instant
// navigation; matikan validasi instant untuk segmen ini.
export const instant = false;

export default function Page() {
  return <HalamanLogin />;
}
