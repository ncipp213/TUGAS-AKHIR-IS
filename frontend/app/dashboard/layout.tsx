import KerangkaDashboard from "./layout-client";

export const instant = false;

export default function LayoutDashboard({ children }: { children: React.ReactNode }) {
  return <KerangkaDashboard>{children}</KerangkaDashboard>;
}
