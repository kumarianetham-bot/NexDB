import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";


export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-base-bg overflow-hidden">
      <div className={`hidden lg:block fixed inset-y-0 left-0 z-40 ${collapsed ? "w-20" : "w-60"}`}>
        <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full w-60">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className={`flex-1 flex flex-col min-w-0 ${collapsed ? "lg:pl-20" : "lg:pl-60"}`}>
        <Outlet context={{ openMobileSidebar: () => setMobileOpen(true) }} />
      </div>
    </div>
  );
}
