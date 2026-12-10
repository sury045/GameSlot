
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: StatCardProps) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className="bg-blue-50 text-blue-600 p-2 rounded-xl">
          <Icon size={20} />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mt-4">
        {value}
      </h2>

      <p className="text-xs text-slate-400 mt-2">{subtitle}</p>
    </div>
  );
}
