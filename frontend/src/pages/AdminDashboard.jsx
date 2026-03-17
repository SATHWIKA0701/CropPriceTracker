import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DollarSign, Leaf, MapPin, Sparkles } from 'lucide-react';
import axios from '../api/axios';
import Sidebar from '../components/Sidebar';
import Loader from '../components/Loader';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ markets: 0, crops: 0, prices: 0 });
  const [overview, setOverview] = useState({ trendOverview: [], cards: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [marketsRes, cropsRes, pricesRes, overviewRes] = await Promise.all([
          axios.get('/markets?limit=100'),
          axios.get('/crops?limit=100'),
          axios.get('/price?limit=200'),
          axios.get('/price/overview'),
        ]);
        setStats({
          markets: marketsRes.data.total || 0,
          crops: cropsRes.data.total || 0,
          prices: pricesRes.data.total || 0,
        });
        setOverview(overviewRes.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const chartData = useMemo(
    () =>
      (overview.trendOverview || []).slice(0, 6).map((item) => ({
        name: item.cropName,
        price: Number(item.latestPrice).toFixed(2),
      })),
    [overview]
  );

  const statCards = [
    { label: 'Markets', value: stats.markets, icon: MapPin, accent: 'from-sky-500 to-cyan-500' },
    { label: 'Crops', value: stats.crops, icon: Leaf, accent: 'from-emerald-500 to-lime-500' },
    { label: 'Price Entries', value: stats.prices, icon: DollarSign, accent: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar />
      <div className="flex-1">
        <div className="mx-auto max-w-7xl p-6 lg:p-8">
          <div className="overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-950 via-green-900 to-lime-900 p-8 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-green-100">Admin dashboard</p>
                <h1 className="mt-2 text-3xl font-bold">Grow a more complete agri-tech demo</h1>
                <p className="mt-2 max-w-2xl text-green-50/85">
                  Track Telangana markets, maintain crop catalogs, and keep your price data ready for charts, alerts, and forecasting.
                </p>
              </div>
              <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/10">
                <Sparkles className="h-8 w-8 text-lime-200" />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20"><Loader /></div>
          ) : (
            <>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {statCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="rounded-[2rem] border border-white bg-white p-6 shadow-sm">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm uppercase tracking-[0.18em] text-slate-500">{card.label}</p>
                          <p className="mt-3 text-4xl font-bold text-slate-900">{card.value}</p>
                        </div>
                        <div className={`rounded-2xl bg-gradient-to-br ${card.accent} p-3 text-white`}>
                          <Icon className="h-6 w-6" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
                <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">Top crop price signals</h2>
                  <div className="mt-6 h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="adminChart" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#16a34a" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value) => `₹${value}`} />
                        <Area type="monotone" dataKey="price" stroke="#15803d" fill="url(#adminChart)" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">Market highlights</h2>
                  <div className="mt-4 space-y-3">
                    {(overview.cards || []).slice(0, 6).map((item) => (
                      <div key={item._id} className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="font-semibold text-slate-900">{item.crop?.name}</p>
                            <p className="text-sm text-slate-600">{item.market?.name} • {item.market?.district}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-emerald-800">₹{Number(item.price).toFixed(2)}</p>
                            <p className="text-xs text-slate-500">{item.crop?.category}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
