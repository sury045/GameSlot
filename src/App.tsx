
import { useState, useEffect, type FormEvent } from "react";
import {
  Gamepad2, CircleDot, LayoutDashboard, CalendarDays,
  Monitor, Users, ChartNoAxesCombined, Settings,
  IndianRupee, CalendarCheck, Activity, Plus, Clock,
  X, Phone, CheckCircle2, Sun, Moon, Ban, SquareStop
} from "lucide-react";

type Resource = {
  id: string;
  name: string;
  type: "PS5" | "Pool";
  status: "Occupied" | "Available" | "Booked";
  customer: string;
  time: string;
  bookingId?: number;
  endAt?: number;
};

type Booking = {
  id: number;
  resourceId: string;
  status: "Booked" | "Active" | "Completed" | "Cancelled";
  actualStartAt?: number;
  actualEndAt?: number;
  name: string;
  phone: string;
  game: "PS5" | "Pool";
  resource: string;
  players: number;
  date: string;
  startTime: string;
  duration: number;
  amount: number;
  endTime: string;
  paymentMethod?: "Cash" | "UPI";
  paidAt?: number;
  createdAt: number;
};

const initialResources: Resource[] = [
  { id: "p1", name: "PS5 - 01", type: "PS5", status: "Available", customer: "", time: "Ready for booking" },
  { id: "p2", name: "PS5 - 02", type: "PS5", status: "Available", customer: "", time: "Ready for booking" },
  { id: "p3", name: "PS5 - 03", type: "PS5", status: "Available", customer: "", time: "Ready for booking" },
  { id: "b1", name: "Pool - 01", type: "Pool", status: "Available", customer: "", time: "Ready for booking" },
  { id: "b2", name: "Pool - 02", type: "Pool", status: "Available", customer: "", time: "Ready for booking" },
  { id: "b3", name: "Pool - 03", type: "Pool", status: "Available", customer: "", time: "Ready for booking" },
];

// GameSlot data is saved in this browser on the admin's device.
const GAME_SLOT_STORAGE_KEY = "gameslot-data-v1";

type SavedGameSlotData = {
  resources: Resource[];
  bookings: Booking[];
};

function loadGameSlotData(): SavedGameSlotData {
  try {
    const saved = localStorage.getItem(GAME_SLOT_STORAGE_KEY);
    if (!saved) {
      return { resources: initialResources, bookings: [] };
    }

    const parsed = JSON.parse(saved) as Partial<SavedGameSlotData>;
    if (Array.isArray(parsed.resources) && Array.isArray(parsed.bookings)) {
      return {
        resources: parsed.resources as Resource[],
        bookings: parsed.bookings as Booking[],
      };
    }
  } catch (error) {
    console.error("Could not load saved GameSlot data:", error);
  }

  return { resources: initialResources, bookings: [] };
}

// Convert 24-hour time (17:30) into 12-hour time (05:30 PM)
function formatTime(time: string) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function calculateEndTime(date: string, time: string, duration: number) {
  const start = new Date(`${date}T${time}`);
  start.setMinutes(start.getMinutes() + duration * 60);

  return start.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatRemainingTime(endAt: number, now: number) {
  const totalSeconds = Math.max(0, Math.ceil((endAt - now) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

function formatTimestampTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function App() {
  const [initialData] = useState<SavedGameSlotData>(() => loadGameSlotData());
  const [resources, setResources] = useState<Resource[]>(initialData.resources);
  const [bookings, setBookings] = useState<Booking[]>(initialData.bookings);
  const [showForm, setShowForm] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => localStorage.getItem("gameslot-theme") === "dark" ? "dark" : "light");
  const [showExtendForm, setShowExtendForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentBookingId, setPaymentBookingId] = useState<number | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"Cash" | "UPI">("UPI");
  const [extendResourceId, setExtendResourceId] = useState("");
  const [extraDuration, setExtraDuration] = useState(0.5);
  const [activePage, setActivePage] = useState("Dashboard");
  const [customerSearch, setCustomerSearch] = useState("");
  const [historyPeriod, setHistoryPeriod] = useState("7");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [customStartDate, setCustomStartDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [customEndDate, setCustomEndDate] = useState(new Date().toLocaleDateString("en-CA"));

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [game, setGame] = useState<"PS5" | "Pool">("PS5");
  const [resourceId, setResourceId] = useState("");
  const [players, setPlayers] = useState(1);
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [startTime, setStartTime] = useState("17:00");
  const [duration, setDuration] = useState(1);

const [now, setNow] = useState(Date.now());

  // Persist bookings and resource/session state whenever either changes.
  useEffect(() => {
    try {
      localStorage.setItem(
        GAME_SLOT_STORAGE_KEY,
        JSON.stringify({ resources, bookings })
      );
    } catch (error) {
      console.error("Could not save GameSlot data:", error);
    }
  }, [resources, bookings]);

  useEffect(() => {
    localStorage.setItem("gameslot-theme", theme);
  }, [theme]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const expiredResources = resources.filter(
      (resource) =>
        resource.status === "Occupied" &&
        resource.endAt !== undefined &&
        now >= resource.endAt
    );

    if (expiredResources.length === 0) return;

    expiredResources.forEach((resource) => {
      const booking = bookings.find(
        (item) => item.id === resource.bookingId && item.status === "Active"
      );

      if (booking && "Notification" in window && Notification.permission === "granted") {
        new Notification("GameSlot session ended", {
          body: `${booking.name}'s session on ${resource.name} has ended.`,
        });
      }
    });

    const expiredBookingIds = expiredResources
      .map((resource) => resource.bookingId)
      .filter((id): id is number => id !== undefined);

    setResources((previous) =>
      previous.map((resource) =>
        expiredResources.some((expired) => expired.id === resource.id)
          ? {
              ...resource,
              status: "Available",
              customer: "",
              time: "Ready for booking",
              bookingId: undefined,
              endAt: undefined,
            }
          : resource
      )
    );

    setBookings((previous) =>
      previous.map((booking) =>
        expiredBookingIds.includes(booking.id)
          ? { ...booking, status: "Completed", actualEndAt: now }
          : booking
      )
    );
  }, [now, resources, bookings]);

  const availableResources = resources.filter(
    (resource) =>
      resource.type === game && resource.status === "Available"
  );

  const selectedResource = resources.find(
    (resource) => resource.id === resourceId
  );

  const pricePerHour =
    game === "Pool"
      ? 250
      : players === 1
      ? 150
      : players === 2
      ? 200
      : 250;

  const totalAmount = pricePerHour * duration;

  const expectedEndTime = calculateEndTime(
    date,
    startTime,
    duration
  );

  function openBookingForm(preselectedResourceId?: string) {
    setName("");
    setPhone("");
    const preselectedResource = resources.find((item) => item.id === preselectedResourceId && item.status === "Available");
    setGame(preselectedResource?.type ?? "PS5");
    setResourceId(preselectedResource?.id ?? "");
    setPlayers(1);
    setDate(new Date().toLocaleDateString("en-CA"));
    setStartTime("17:00");
    setDuration(1);
    setShowForm(true);
  }

  function handleGameChange(value: "PS5" | "Pool") {
    setGame(value);
    setResourceId("");
  }

  function handleBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !phone.trim()) {
      alert("Please enter customer details.");
      return;
    }

    if (!selectedResource || selectedResource.status !== "Available") {
      alert("Please manually select an available resource.");
      return;
    }

    if (!date || !startTime || duration <= 0) {
      alert("Please complete the booking details.");
      return;
    }

    const newBooking: Booking = {
      id: Date.now(),
      resourceId,
      status: "Booked",
      name: name.trim(),
      phone,
      game,
      resource: selectedResource.name,
      players: game === "PS5" ? players : 0,
      date,
      startTime,
      duration,
      amount: totalAmount,
      endTime: expectedEndTime,
      createdAt: Date.now(),
    };

    setBookings((previous) => [newBooking, ...previous]);

    setResources((previous) =>
      previous.map((resource) =>
        resource.id === resourceId
          ? {
              ...resource,
              status: "Booked",
              customer: name.trim(),
              time: `Scheduled for ${formatTime(startTime)}`,
              bookingId: newBooking.id,
              endAt: undefined,
            }
          : resource
      )
    );

    setShowForm(false);
    alert("Booking created successfully!");
  }

  async function startSession(resource: Resource) {
    if (!resource.bookingId || resource.status !== "Booked") {
      alert("No valid booking is linked to this resource.");
      return;
    }

    const booking = bookings.find((item) => item.id === resource.bookingId);
    if (!booking || booking.status !== "Booked") {
      alert("This booking could not be found or has already started.");
      return;
    }

    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }

    const startedAt = Date.now();
    const endsAt = startedAt + booking.duration * 60 * 60 * 1000;

    setResources((previous) =>
      previous.map((item) =>
        item.id === resource.id
          ? { ...item, status: "Occupied", time: "Session in progress", endAt: endsAt }
          : item
      )
    );

    setBookings((previous) =>
      previous.map((item) =>
        item.id === booking.id
          ? { ...item, status: "Active", actualStartAt: startedAt, actualEndAt: endsAt }
          : item
      )
    );
  }

  function cancelBooking(resource: Resource) {
    if (!resource.bookingId || resource.status !== "Booked") return;
    const booking = bookings.find((item) => item.id === resource.bookingId && item.status === "Booked");
    if (!booking) return;
    if (!window.confirm(`Cancel ${booking.name}'s booking on ${resource.name}?`)) return;
    setBookings((previous) => previous.map((item) => item.id === booking.id ? { ...item, status: "Cancelled", actualEndAt: Date.now() } : item));
    setResources((previous) => previous.map((item) => item.id === resource.id ? { ...item, status: "Available", customer: "", time: "Ready for booking", bookingId: undefined, endAt: undefined } : item));
  }

  function endSession(resource: Resource) {
    if (!resource.bookingId || resource.status !== "Occupied") return;
    const booking = bookings.find((item) => item.id === resource.bookingId && item.status === "Active");
    if (!booking) return;
    if (!window.confirm(`End ${booking.name}'s session on ${resource.name} now?`)) return;
    const endedAt = Date.now();
    setBookings((previous) => previous.map((item) => item.id === booking.id ? { ...item, status: "Completed", actualEndAt: endedAt } : item));
    setResources((previous) => previous.map((item) => item.id === resource.id ? { ...item, status: "Available", customer: "", time: "Ready for booking", bookingId: undefined, endAt: undefined } : item));
  }

  function openExtendForm(resource: Resource) {
    if (resource.status !== "Occupied" || !resource.bookingId) return;
    setExtendResourceId(resource.id);
    setExtraDuration(0.5);
    setShowExtendForm(true);
  }

  function handleExtendSession(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const resource = resources.find((item) => item.id === extendResourceId);
    if (!resource || resource.status !== "Occupied" || !resource.bookingId || !resource.endAt) {
      alert("This resource does not have an active session to extend.");
      setShowExtendForm(false);
      return;
    }

    const booking = bookings.find(
      (item) => item.id === resource.bookingId && item.status === "Active"
    );
    if (!booking) {
      alert("The active booking could not be found.");
      setShowExtendForm(false);
      return;
    }

    const hourlyRate = booking.game === "Pool"
      ? 250
      : booking.players === 1
      ? 150
      : booking.players === 2
      ? 200
      : 250;
    const addedAmount = hourlyRate * extraDuration;
    const updatedEndAt = resource.endAt + extraDuration * 60 * 60 * 1000;

    setResources((previous) =>
      previous.map((item) =>
        item.id === resource.id
          ? { ...item, endAt: updatedEndAt, time: "Session extended" }
          : item
      )
    );

    setBookings((previous) =>
      previous.map((item) =>
        item.id === booking.id
          ? {
              ...item,
              duration: item.duration + extraDuration,
              amount: item.amount + addedAmount,
              actualEndAt: updatedEndAt,
              endTime: formatTimestampTime(updatedEndAt),
            }
          : item
      )
    );

    setShowExtendForm(false);
    alert(`Session extended by ${extraDuration} hour(s). Additional charge: ₹${addedAmount}.`);
  }

  function openPaymentForm(booking: Booking) {
    setPaymentBookingId(booking.id);
    setSelectedPaymentMethod("UPI");
    setShowPaymentForm(true);
  }

  function handleRecordPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (paymentBookingId === null) return;

    setBookings((previous) =>
      previous.map((booking) =>
        booking.id === paymentBookingId
          ? { ...booking, paymentMethod: selectedPaymentMethod, paidAt: Date.now() }
          : booking
      )
    );
    setShowPaymentForm(false);
    setPaymentBookingId(null);
  }

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Bookings", icon: CalendarDays },
    { label: "Resources", icon: Monitor },
    { label: "History", icon: ChartNoAxesCombined },
  ];

  const availableCount = resources.filter(
    (r) => r.status === "Available"
  ).length;

  const todayKey = new Date().toLocaleDateString("en-CA");
  const todayBookingsCount = bookings.filter(
    (booking) => new Date(booking.createdAt).toLocaleDateString("en-CA") === todayKey
  ).length;
  const todayRevenue = bookings
    .filter((booking) => booking.paymentMethod && new Date(booking.paidAt ?? booking.createdAt).toLocaleDateString("en-CA") === todayKey)
    .reduce((sum, booking) => sum + booking.amount, 0);

  const historyStart = new Date();
  historyStart.setHours(0, 0, 0, 0);
  const historyEnd = new Date();
  historyEnd.setHours(23, 59, 59, 999);

  if (historyPeriod === "yesterday") {
    historyStart.setDate(historyStart.getDate() - 1);
    historyEnd.setDate(historyEnd.getDate() - 1);
  } else if (historyPeriod === "month") {
    historyStart.setDate(1);
  } else if (historyPeriod === "custom") {
    historyStart.setTime(new Date(`${customStartDate}T00:00:00`).getTime());
    historyEnd.setTime(new Date(`${customEndDate}T23:59:59.999`).getTime());
  } else if (historyPeriod !== "today") {
    historyStart.setDate(historyStart.getDate() - Number(historyPeriod) + 1);
  }

  const filteredHistory = bookings
    .filter((booking) => (booking.paidAt ?? booking.createdAt) >= historyStart.getTime() && (booking.paidAt ?? booking.createdAt) <= historyEnd.getTime())
    .filter((booking) => paymentFilter === "All" || (paymentFilter === "Pending" ? !booking.paymentMethod : booking.paymentMethod === paymentFilter))
    .filter((booking) => `${booking.name} ${booking.phone}`.toLowerCase().includes(customerSearch.trim().toLowerCase()))
    .sort((a, b) => b.createdAt - a.createdAt);

  function downloadHistory() {
    const rows = [
      ["Date", "Time", "Customer", "Phone", "Game", "Resource", "Amount (INR)", "Payment Method", "Status"],
      ...filteredHistory.map((booking) => [
        new Date(booking.paidAt ?? booking.createdAt).toLocaleDateString("en-IN"),
        new Date(booking.paidAt ?? booking.createdAt).toLocaleTimeString("en-IN"),
        booking.name,
        booking.phone,
        booking.game,
        booking.resource,
        String(booking.amount),
        booking.paymentMethod ?? "Pending",
        booking.status,
      ]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gameslot-history-${todayKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div data-theme={theme} className="min-h-screen flex bg-[#F7FAFF] text-slate-800">
      <style>{`
        [data-theme="dark"] { background:#0b1220 !important; color:#e2e8f0 !important; color-scheme:dark; }
        [data-theme="dark"] .bg-white { background-color:#172235 !important; }
        [data-theme="dark"] .bg\[\#F7FAFF\] { background-color:#0b1220 !important; }
        [data-theme="dark"] .text-slate-900, [data-theme="dark"] .text-slate-800 { color:#f1f5f9 !important; }
        [data-theme="dark"] .text-slate-700, [data-theme="dark"] .text-slate-600, [data-theme="dark"] .text-slate-500 { color:#cbd5e1 !important; }
        [data-theme="dark"] .text-slate-400 { color:#94a3b8 !important; }
        [data-theme="dark"] .border-slate-100, [data-theme="dark"] .border-slate-200 { border-color:#334155 !important; }
        [data-theme="dark"] input, [data-theme="dark"] select { background-color:#0f1a2b !important; color:#e2e8f0 !important; border-color:#475569 !important; }
        [data-theme="dark"] .bg-blue-50 { background-color:#172f50 !important; }
        [data-theme="dark"] .text-blue-700, [data-theme="dark"] .text-blue-600 { color:#93c5fd !important; }
        [data-theme="dark"] .bg-emerald-50 { background-color:#123329 !important; }
        [data-theme="dark"] .bg-amber-50 { background-color:#3b2d13 !important; }
        [data-theme="dark"] .bg-red-50 { background-color:#451b25 !important; }
        [data-theme="dark"] .divide-slate-100 > :not([hidden]) ~ :not([hidden]) { border-color:#334155 !important; }
      `}</style>

      {/* SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-100 flex-col fixed inset-y-0 left-0 z-20">
        <div className="px-6 py-7 flex items-center gap-3">
          <div className="bg-blue-600 p-2.5 rounded-xl text-white">
            <Gamepad2 size={23} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">GameSlot</h1>
            <p className="text-xs text-slate-400">Cafe Management</p>
          </div>
        </div>

        <p className="px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Workspace
        </p>

        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.label;

            return (
              <button
                key={item.label}
                onClick={() => setActivePage(item.label)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-5 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
              A
            </div>
            <div>
              <p className="text-sm font-semibold">Cafe Admin</p>
              <p className="text-xs text-slate-400">Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-64 min-w-0 p-5 md:p-8">

        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <p className="text-sm text-slate-400">Overview</p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              {activePage}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Welcome back! Here's what's happening at your cafe.
            </p>
          </div>

          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            {theme === "light" ? "Dark mode" : "Light mode"}
          </button>
          <button
            onClick={() => openBookingForm()}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <Plus size={18} /> New Booking
          </button>
          </div>
        </header>

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

              {[
                {
                  title: "Today's Revenue",
                  value: `₹${todayRevenue.toLocaleString("en-IN")}`,
                  subtitle: "Recorded today",
                  icon: IndianRupee,
                },
                {
                  title: "Today's Bookings",
                  value: String(todayBookingsCount),
                  subtitle: "Bookings created today",
                  icon: CalendarCheck,
                },
                {
                  title: "Active Sessions",
                  value: `${resources.filter((r) => r.status === "Occupied").length} / 6`,
                  subtitle: "Currently in use",
                  icon: Activity,
                },
                {
                  title: "Available",
                  value: `${availableCount} / 6`,
                  subtitle: "Resources ready",
                  icon: Monitor,
                },
              ].map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.title}
                    className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm"
                  >
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500">{stat.title}</p>
                      <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                        <Icon size={19} />
                      </div>
                    </div>
                    <h2 className="text-2xl font-bold mt-4 text-slate-900">
                      {stat.value}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {stat.subtitle}
                    </p>
                  </div>
                );
              })}
            </section>

            <section className="mb-8">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Gaming Resources
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Monitor your PS5 consoles and pool tables.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {resources.map((resource) => (
                  <div
                    key={resource.id}
                    role={resource.status === "Available" ? "button" : undefined}
                    tabIndex={resource.status === "Available" ? 0 : undefined}
                    onClick={() => resource.status === "Available" && openBookingForm(resource.id)}
                    onKeyDown={(event) => { if (resource.status === "Available" && (event.key === "Enter" || event.key === " ")) openBookingForm(resource.id); }}
                    className={`bg-white rounded-2xl border border-slate-100 p-5 shadow-sm transition ${resource.status === "Available" ? "cursor-pointer hover:border-blue-300 hover:shadow-md" : ""}`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="bg-blue-50 text-blue-600 p-3 rounded-xl">
                        {resource.type === "PS5" ? (
                          <Monitor size={22} />
                        ) : (
                          <CircleDot size={22} />
                        )}
                      </div>

                      <span
                        className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                          resource.status === "Occupied"
                            ? "bg-red-50 text-red-600"
                            : resource.status === "Booked"
                            ? "bg-amber-50 text-amber-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {resource.status}
                      </span>
                    </div>

                    <h3 className="font-bold mt-4">{resource.name}</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {resource.type === "PS5" ? "PlayStation 5" : "8 Ball Pool"}
                    </p>

                    <div className="border-t border-slate-100 mt-4 pt-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Users size={15} />
                        {resource.customer || "No active customer"}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
                        <Clock size={14} />
                        {resource.status === "Occupied" && resource.endAt
                          ? `Time left: ${formatRemainingTime(resource.endAt, now)}`
                          : resource.time}
                      </div>
                      {resource.status === "Booked" && resource.bookingId && (
                        <button
                          onClick={() => startSession(resource)}
                          className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold transition"
                        >
                          Start Session
                        </button>
                      )}
                      {resource.status === "Occupied" && resource.bookingId && (
                        <button
                          onClick={() => openExtendForm(resource)}
                          className="mt-4 w-full border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl py-2.5 text-sm font-semibold transition"
                        >
                          Extend Session
                        </button>
                      )}
                      {resource.status === "Booked" && resource.bookingId && (
                        <button
                          onClick={() => cancelBooking(resource)}
                          className="mt-2 w-full bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 text-sm font-semibold transition"
                        >
                          <span className="inline-flex items-center justify-center gap-2"><Ban size={16} /> Cancel Booking</span>
                        </button>
                      )}
                      {resource.status === "Occupied" && resource.bookingId && (
                        <button
                          onClick={() => endSession(resource)}
                          className="mt-2 w-full bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 text-sm font-semibold transition"
                        >
                          <span className="inline-flex items-center justify-center gap-2"><SquareStop size={16} /> End Session</span>
                        </button>
                      )}
                      {resource.status === "Available" && (
                        <p className="mt-4 text-center text-xs font-semibold text-blue-600">Tap to create a booking →</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* OTHER NAVIGATION PAGES */}
        {activePage !== "Dashboard" && (
          <section className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            {activePage === "Bookings" && (
              <>
                <h2 className="font-bold text-lg mb-4">All Bookings</h2>
                <BookingTable bookings={bookings} />
              </>
            )}

            {activePage === "Resources" && (
              <>
                <h2 className="font-bold text-lg mb-4">All Gaming Resources</h2>
                <div className="space-y-3">
                  {resources.map((resource) => (
                    <div key={resource.id} onClick={() => resource.status === "Available" && openBookingForm(resource.id)} className={`flex justify-between items-center border-b py-3 gap-3 ${resource.status === "Available" ? "cursor-pointer hover:bg-blue-50 rounded-lg px-2" : ""}`}>
                      <div>
                        <p className="font-semibold">{resource.name}</p>
                        <p className="text-xs text-slate-400">{resource.customer || (resource.status === "Available" ? "Available · tap to book" : "No customer")}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm">{resource.status}</span>
                        {resource.status === "Booked" && resource.bookingId && (
                          <button
                            onClick={() => startSession(resource)}
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3 py-2 text-xs font-semibold"
                          >
                            Start Session
                          </button>
                        )}
                        {resource.status === "Occupied" && resource.endAt && (
                          <span className="text-xs text-slate-500 tabular-nums">
                            {formatRemainingTime(resource.endAt, now)}
                          </span>
                        )}
                        {resource.status === "Booked" && resource.bookingId && <button onClick={(event) => { event.stopPropagation(); cancelBooking(resource); }} className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-3 py-2 text-xs font-semibold">Cancel</button>}
                        {resource.status === "Occupied" && resource.bookingId && <button onClick={(event) => { event.stopPropagation(); endSession(resource); }} className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-3 py-2 text-xs font-semibold">End Session</button>}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activePage === "History" && (
              <>
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-bold text-lg">Transaction History</h2>
                    <p className="text-sm text-slate-400 mt-1">A simple, chronological payment log.</p>
                  </div>
                  <button onClick={downloadHistory} className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-3 text-sm font-semibold">
                    <CalendarCheck size={17} /> Download transactions
                  </button>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 mb-6">
                  <p className="text-sm text-slate-500">Today's revenue</p>
                  <p className="text-3xl font-bold text-blue-700 mt-1">₹{todayRevenue.toLocaleString("en-IN")}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-2">Date range</label>
                    <select value={historyPeriod} onChange={(e) => setHistoryPeriod(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-white text-sm">
                      <option value="today">Today</option>
                      <option value="yesterday">Yesterday</option>
                      <option value="7">Last 7 days</option>
                      <option value="month">This month</option>
                      <option value="30">Last 30 days</option>
                      <option value="90">Last 90 days</option>
                      <option value="custom">Custom date range</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-2">Payment method</label>
                    <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-white text-sm">
                      <option value="All">All payments</option>
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Pending">Payment pending</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-2">Search customer</label>
                    <input type="search" value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Name or phone number" className="w-full border border-slate-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-blue-500" />
                  </div>
                </div>

                {historyPeriod === "custom" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-2">From date</label>
                      <input type="date" value={customStartDate} max={customEndDate} onChange={(e) => setCustomStartDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-white text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-2">To date</label>
                      <input type="date" value={customEndDate} min={customStartDate} onChange={(e) => setCustomEndDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-white text-sm" />
                    </div>
                  </div>
                )}

                <div className="divide-y divide-slate-100">
                  {filteredHistory.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="mx-auto text-slate-300" size={34} />
                      <p className="text-slate-500 font-medium mt-3">No transactions found</p>
                      <p className="text-sm text-slate-400 mt-1">Try changing the date range or payment filter.</p>
                    </div>
                  ) : filteredHistory.map((booking) => (
                    <article key={booking.id} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${booking.paymentMethod === "UPI" ? "bg-violet-50 text-violet-600" : booking.paymentMethod === "Cash" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                          <IndianRupee size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{booking.name}</p>
                          <p className="text-xs text-slate-500 mt-1">{booking.game === "Pool" ? "8 Ball Pool" : `PS5 · ${booking.players} ${booking.players === 1 ? "player" : "players"}`} · {booking.resource}</p>
                          <p className="text-xs text-slate-400 mt-1">{new Date(booking.paidAt ?? booking.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · {new Date(booking.paidAt ?? booking.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · {booking.phone}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-slate-900">₹{booking.amount.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-slate-500 mt-1">{booking.paymentMethod ?? "Payment pending"}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{booking.status}</p>
                        {!booking.paymentMethod && (
                          <button onClick={() => openPaymentForm(booking)} className="mt-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">
                            Record Payment
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* RECENT BOOKINGS */}
        {activePage === "Dashboard" && (
          <section className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900">Recent Bookings</h2>
            <p className="text-sm text-slate-400 mt-1 mb-5">
              Latest customer reservations
            </p>
            <BookingTable bookings={bookings} />
          </section>
        )}

      </main>

      {/* NEW BOOKING MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">

            <div className="flex justify-between items-center p-6 border-b">
              <div>
                <h2 className="text-xl font-bold">Create New Booking</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Enter customer and reservation details.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleBooking} className="p-6 space-y-5">

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Customer name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter customer name"
                    className="w-full mt-2 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Phone number</label>
                  <input
                    required
                    type="tel"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit phone number"
                    className="w-full mt-2 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Gaming option</label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => handleGameChange("PS5")}
                    className={`flex justify-center items-center gap-2 p-4 rounded-xl border font-semibold ${
                      game === "PS5"
                        ? "border-blue-500 bg-blue-50 text-blue-600"
                        : "border-slate-200 text-slate-500"
                    }`}
                  >
                    <Gamepad2 size={20} /> PS5
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGameChange("Pool")}
                    className={`flex justify-center items-center gap-2 p-4 rounded-xl border font-semibold ${
                      game === "Pool"
                        ? "border-blue-500 bg-blue-50 text-blue-600"
                        : "border-slate-200 text-slate-500"
                    }`}
                  >
                    <CircleDot size={20} /> 8 Ball Pool
                  </button>
                </div>
              </div>

              {game === "PS5" && (
                <div>
                  <label className="text-sm font-medium">Number of players</label>
                  <select
                    value={players}
                    onChange={(e) => setPlayers(Number(e.target.value))}
                    className="w-full mt-2 border border-slate-200 rounded-xl px-4 py-3 bg-white"
                  >
                    <option value={1}>1 Player — ₹150/hour</option>
                    <option value={2}>2 Players — ₹200/hour</option>
                    <option value={3}>3 Players — ₹250/hour</option>
                    <option value={4}>4 Players — ₹250/hour</option>
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm font-medium">
                  Select resource manually
                </label>
                <select
                  required
                  value={resourceId}
                  onChange={(e) => setResourceId(e.target.value)}
                  className="w-full mt-2 border border-slate-200 rounded-xl px-4 py-3 bg-white"
                >
                  <option value="">Choose a resource</option>
                  {availableResources.map((resource) => (
                    <option key={resource.id} value={resource.id}>
                      {resource.name} — Available
                    </option>
                  ))}
                </select>
                {availableResources.length === 0 && (
                  <p className="text-sm text-red-500 mt-2">
                    No available resources of this type.
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">Booking date</label>
                  <input
                    required
                    type="date"
                    min={new Date().toLocaleDateString("en-CA")}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full mt-2 border border-slate-200 rounded-xl px-3 py-3"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Start time</label>
                  <input
                    required
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full mt-2 border border-slate-200 rounded-xl px-3 py-3"
                  />
                  <p className="text-xs text-slate-400 mt-1">
                    Display: {formatTime(startTime)}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium">Duration</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full mt-2 border border-slate-200 rounded-xl px-3 py-3 bg-white"
                  >
                    {[1, 1.5, 2, 2.5, 3, 3.5, 4, 5].map((hours) => (
                      <option key={hours} value={hours}>
                        {hours} {hours === 1 ? "hour" : "hours"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Price per hour</span>
                  <span>₹{pricePerHour}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 mt-2">
                  <span>Duration</span>
                  <span>{duration} hours</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 mt-2">
                  <span>Start time</span>
                  <span>{formatTime(startTime)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 mt-2">
                  <span>Expected end time</span>
                  <span>{expectedEndTime}</span>
                </div>
                <div className="border-t border-blue-200 mt-4 pt-4 flex justify-between items-center">
                  <span className="font-semibold">Total amount</span>
                  <span className="text-2xl font-bold text-blue-600">
                    ₹{totalAmount}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 border border-slate-200 text-slate-600 rounded-xl py-3 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!availableResources.length || !resourceId}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl py-3 font-semibold"
                >
                  Confirm Booking
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {showPaymentForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b">
              <div>
                <h2 className="text-xl font-bold">Record Payment</h2>
                <p className="text-sm text-slate-400 mt-1">Choose how the customer paid.</p>
              </div>
              <button type="button" onClick={() => setShowPaymentForm(false)} className="p-2 rounded-lg hover:bg-slate-100">
                <X size={21} />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-5">
              <div>
                <label className="text-sm font-medium">Payment method</label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  {(["UPI", "Cash"] as const).map((method) => (
                    <button key={method} type="button" onClick={() => setSelectedPaymentMethod(method)} className={`rounded-xl border p-4 font-semibold ${selectedPaymentMethod === method ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500"}`}>
                      {method}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowPaymentForm(false)} className="flex-1 border border-slate-200 text-slate-600 rounded-xl py-3 font-semibold">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showExtendForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b">
              <div>
                <h2 className="text-xl font-bold">Extend Session</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Add more time to the active session.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExtendForm(false)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleExtendSession} className="p-6 space-y-5">
              <div>
                <label className="text-sm font-medium">Additional duration</label>
                <select
                  value={extraDuration}
                  onChange={(e) => setExtraDuration(Number(e.target.value))}
                  className="w-full mt-2 border border-slate-200 rounded-xl px-4 py-3 bg-white"
                >
                  <option value={0.5}>30 minutes</option>
                  <option value={1}>1 hour</option>
                  <option value={1.5}>1 hour 30 minutes</option>
                  <option value={2}>2 hours</option>
                </select>
              </div>

              {(() => {
                const activeResource = resources.find((item) => item.id === extendResourceId);
                const activeBooking = bookings.find(
                  (item) => item.id === activeResource?.bookingId && item.status === "Active"
                );
                const hourlyRate = !activeBooking
                  ? 0
                  : activeBooking.game === "Pool"
                  ? 250
                  : activeBooking.players === 1
                  ? 150
                  : activeBooking.players === 2
                  ? 200
                  : 250;
                return (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Additional time</span>
                      <span>{extraDuration === 0.5 ? "30 minutes" : `${extraDuration} hours`}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Rate per hour</span>
                      <span>₹{hourlyRate}</span>
                    </div>
                    <div className="border-t border-blue-200 pt-3 flex justify-between items-center">
                      <span className="font-semibold">Additional charge</span>
                      <span className="text-xl font-bold text-blue-600">
                        ₹{hourlyRate * extraDuration}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowExtendForm(false)}
                  className="flex-1 border border-slate-200 text-slate-600 rounded-xl py-3 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold"
                >
                  Confirm Extension
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingTable({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) {
    return (
      <div className="text-center py-10">
        <CheckCircle2 className="mx-auto text-slate-300" size={35} />
        <p className="text-sm text-slate-400 mt-3">
          No new bookings yet. Create your first booking!
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-slate-400 border-b">
          <tr>
            <th className="py-3 pr-4">Customer</th>
            <th className="pr-4">Resource</th>
            <th className="pr-4">Date</th>
            <th className="pr-4">Start</th>
            <th className="pr-4">End</th>
            <th className="pr-4">Duration</th>
            <th className="pr-4">Status</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr key={booking.id} className="border-b last:border-0">
              <td className="py-4 pr-4">
                <p className="font-semibold">{booking.name}</p>
                <p className="text-xs text-slate-400">{booking.phone}</p>
              </td>
              <td className="pr-4">{booking.resource}</td>
              <td className="pr-4">{booking.date}</td>
              <td className="pr-4">{formatTime(booking.startTime)}</td>
              <td className="pr-4">{booking.endTime}</td>
              <td className="pr-4">{booking.duration} hr</td>
              <td className="pr-4">
                <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${
                  booking.status === "Active"
                    ? "bg-blue-50 text-blue-600"
                    : booking.status === "Completed"
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
                }`}>
                  {booking.status}
                </span>
              </td>
              <td className="font-semibold">₹{booking.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
