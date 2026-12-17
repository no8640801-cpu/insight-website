import { LogOut } from "lucide-react";

import { logout } from "@/app/dashboard/actions";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="admin-topbar">
        <SiteControls />
        <form action={logout}>
          <button type="submit" className="admin-signout">
            <LogOut size={15} />
            <T en="Sign Out" ar="تسجيل الخروج" />
          </button>
        </form>
      </div>
      {children}
    </>
  );
}
