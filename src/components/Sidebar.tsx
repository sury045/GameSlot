
import {
  LayoutDashboard,
  CalendarDays,
  Gamepad2,
  Users,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  CircleHelp,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Bookings", icon: CalendarDays },
  { name: "Resources", icon: Gamepad2 },
  { name: "Customers", icon: Users },
  { name: "Reports", icon: ChartNoAxesCombined },
];

export default function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-white border-r border-slate-100 flex flex-col p-5">
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-blue-600 text-white p-2 rounded-xl">
          <Gamepad2 size={25} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">GameSlot</h1>
          <p className="text-xs text-slate-400">Cafe Management</p>
        </div>
      </div>

      <p className="text-xs font-semibold text-slate-400 uppercase mb-4">
        Workspace
      </p>

      <nav className="space-y-2">
        {menuItems.map((item, index) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                index === 0
                  ? "bg-blue-50 text-blue-600"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <Icon size={19} />
              {item.name}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-2">
        <button className="flex items-center gap-3 px-4 py-3 text-sm text-slate-500">
          <CircleHelp size={19} /> Help & Support
        </button>
        <button className="flex items-center gap-3 px-4 py-3 text-sm text-slate-500">
          <Settings size={19} /> Settings
        </button>
        <div className="border-t pt-4 mt-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700">
            A
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold">Cafe Admin</p>
            <p className="text-xs text-slate-400">Administrator</p>
          </div>
          <LogOut size={18} className="text-slate-400" />
        </div>
      </div>
    </aside>
  );
}
