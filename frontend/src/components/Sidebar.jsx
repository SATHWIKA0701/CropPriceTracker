import { NavLink } from 'react-router-dom';
import { BarChart3, DollarSign, Leaf, MapPin, Sprout } from 'lucide-react';

export default function Sidebar() {
  const menuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: BarChart3 },
    { label: 'Markets', path: '/admin/markets', icon: MapPin },
    { label: 'Crops', path: '/admin/crops', icon: Leaf },
    { label: 'Prices', path: '/admin/prices', icon: DollarSign },
  ];

  return (
    <aside className="hidden min-h-screen w-72 border-r border-emerald-100 bg-gradient-to-b from-emerald-950 via-green-900 to-lime-900 text-white lg:block">
      <div className="sticky top-16 p-6">
        <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-lime-300/15 p-2">
              <Sprout className="h-5 w-5 text-lime-200" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-green-100">Admin panel</p>
              <h2 className="text-xl font-semibold">Agri control center</h2>
            </div>
          </div>
        </div>

        <nav className="mt-8 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    isActive ? 'bg-white text-emerald-950 shadow-lg' : 'text-green-100 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
