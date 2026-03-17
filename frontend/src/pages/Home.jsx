import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  BellRing,
  Compass,
  Filter,
  LineChart as LineChartIcon,
  MapPin,
  MoveRight,
  Sparkles,
  Sprout,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import axios from '../api/axios';
import PriceChart from '../components/PriceChart';
import Loader from '../components/Loader';

const ALERTS_KEY = 'crop-alerts';
const FAVORITES_KEY = 'crop-favorites';

const badgeClass = (change) =>
  change > 0
    ? 'bg-emerald-50 text-emerald-700'
    : change < 0
      ? 'bg-rose-50 text-rose-700'
      : 'bg-amber-50 text-amber-700';

export default function Home() {
  const { register, watch, setValue } = useForm({
    defaultValues: {
      district: '',
      category: '',
      market: '',
      crop: '',
      days: '30',
      locationMode: 'device',
    },
  });

  const [markets, setMarkets] = useState([]);
  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState([]);
  const [overview, setOverview] = useState({ cards: [], marketHighlights: [], trendOverview: [] });
  const [selectedPrice, setSelectedPrice] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [alertPreview, setAlertPreview] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  const selectedDistrict = watch('district');
  const selectedCategory = watch('category');
  const selectedMarket = watch('market');
  const selectedCrop = watch('crop');
  const selectedDays = watch('days');
  const locationMode = watch('locationMode');

  const filteredMarkets = useMemo(() => {
    return selectedDistrict ? markets.filter((market) => market.district === selectedDistrict) : markets;
  }, [markets, selectedDistrict]);

  const filteredCrops = useMemo(() => {
    return selectedCategory ? crops.filter((crop) => crop.category === selectedCategory) : crops;
  }, [crops, selectedCategory]);

  useEffect(() => {
    const storedFavorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    const storedAlerts = JSON.parse(localStorage.getItem(ALERTS_KEY) || '[]');
    setFavorites(storedFavorites);
    setAlerts(storedAlerts);
    initializePage();
  }, []);

  useEffect(() => {
    if (selectedDistrict || selectedCategory) {
      fetchOverview();
    }
  }, [selectedDistrict, selectedCategory]);

  useEffect(() => {
    if (selectedMarket && selectedCrop) {
      fetchSelectionData();
    }
  }, [selectedMarket, selectedCrop, selectedDays]);

  useEffect(() => {
    if (locationMode === 'device') {
      detectLocation();
    } else {
      setGeoMessage('Manual location mode enabled. Use the filters to change district, market, or crop.');
    }
  }, [locationMode, markets.length]);

  const initializePage = async () => {
    try {
      setLoading(true);
      const [marketsRes, cropsRes, overviewRes] = await Promise.all([
        axios.get('/markets?limit=100'),
        axios.get('/crops?limit=100'),
        axios.get('/price/overview'),
      ]);

      const marketList = marketsRes.data.markets || [];
      const cropList = cropsRes.data.crops || [];
      setMarkets(marketList);
      setCrops(cropList);
      setCategories(cropsRes.data.categories || []);
      setOverview(overviewRes.data);

      if (marketList[0]) setValue('district', marketList[0].district);
      if (cropList[0]) setValue('crop', cropList[0]._id);
      if (marketList[0]) setValue('market', marketList[0]._id);
    } catch (error) {
      console.error('Initialization failed', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOverview = async () => {
    try {
      const { data } = await axios.get('/price/overview', {
        params: {
          district: selectedDistrict || undefined,
          category: selectedCategory || undefined,
        },
      });
      setOverview(data);
    } catch (error) {
      console.error('Overview fetch failed', error);
    }
  };

  const detectLocation = async () => {
    if (!markets.length || !navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data } = await axios.get('/markets/nearby', {
            params: {
              lat: coords.latitude,
              lng: coords.longitude,
              limit: 3,
            },
          });

          const nearest = data.markets?.[0];
          if (nearest) {
            setValue('district', nearest.district);
            setValue('market', nearest._id);
            setGeoMessage(`Showing markets near ${nearest.district}. Closest mandi: ${nearest.name}.`);
          }
        } catch (error) {
          setGeoMessage('Unable to detect nearby markets right now. You can still use manual filters.');
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setGeoLoading(false);
        setGeoMessage('Location access denied. Switch to manual mode to browse Telangana markets.');
      }
    );
  };

  const saveAlert = (cropId, marketId) => {
    const nextAlerts = Array.from(
      new Set([...alerts.map((entry) => `${entry.cropId}-${entry.marketId}`), `${cropId}-${marketId}`])
    ).map((key) => {
      const [savedCropId, savedMarketId] = key.split('-');
      return { cropId: savedCropId, marketId: savedMarketId };
    });

    setAlerts(nextAlerts);
    localStorage.setItem(ALERTS_KEY, JSON.stringify(nextAlerts));
  };

  const toggleFavorite = (crop) => {
    const exists = favorites.some((item) => item._id === crop._id);
    const next = exists ? favorites.filter((item) => item._id !== crop._id) : [...favorites, crop];
    setFavorites(next);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  };

  const fetchSelectionData = async () => {
    try {
      setLoading(true);
      const [todayRes, historyRes, predictionRes, alertRes] = await Promise.all([
        axios.get(`/price/today/${selectedMarket}/${selectedCrop}`),
        axios.get(`/price/history/${selectedMarket}/${selectedCrop}/${selectedDays}`),
        axios.get(`/price/predict/${selectedMarket}/${selectedCrop}`, { params: { daysAhead: 7 } }),
        axios.get(`/price/alerts/${selectedMarket}/${selectedCrop}`),
      ]);

      setSelectedPrice(todayRes.data.price);
      setPriceHistory(historyRes.data.prices || []);
      setPrediction(predictionRes.data);
      setAlertPreview(alertRes.data);
      saveAlert(selectedCrop, selectedMarket);
    } catch (error) {
      console.error('Selection fetch failed', error);
      setSelectedPrice(null);
      setPriceHistory([]);
      setPrediction(null);
      setAlertPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const chartData = useMemo(() => {
    const history = priceHistory.map((item) => ({
      date: item.date,
      price: Number(item.price),
    }));

    const forecasts = (prediction?.predictions || []).map((item) => ({
      date: item.date,
      forecast: Number(item.price),
    }));

    const combined = [...history];
    forecasts.forEach((entry) => {
      combined.push({ date: entry.date, price: null, forecast: entry.forecast });
    });

    return combined;
  }, [priceHistory, prediction]);

  const latestChange = alertPreview?.difference || 0;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(236,253,245,0.95),_rgba(248,250,252,1)_45%,_rgba(236,253,245,0.85)_100%)] text-slate-900">
      <section className="relative min-h-[720px] overflow-hidden border-b border-emerald-100">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          ref={(el) => {
            if (el) el.playbackRate = 0.50;
          }}
        >
          <source src={import.meta.env.VITE_BG_VIDEO_URL} type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(5,46,22,0.68),rgba(21,128,61,0.58),rgba(132,204,22,0.25))]" />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(253,224,71,0.15),transparent_24%)]" />

        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr,0.8fr] lg:px-8 lg:py-20">
          <div className="space-y-6 text-white">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 backdrop-blur">
              <Sparkles className="h-4 w-4 text-lime-200" /> Telangana mandi intelligence for farmers
            </span>

            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Understand today&apos;s crop prices and tomorrow&apos;s direction before you sell.
              </h1>
              <p className="max-w-2xl text-lg text-emerald-50/90">
                Compare nearby markets, explore crop trends, and use a built-in forecast assistant designed for Telangana farmers and agri-tech demos.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Nearby mandi view', 'Location-aware crop cards with district filters.'],
                ['AI forecast', '7-day future price prediction with simple explanations.'],
                ['Daily alerts', 'Save a crop search and review next-day price movement.'],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-3xl bg-white/10 p-4 backdrop-blur ring-1 ring-white/15"
                >
                  <div className="font-semibold">{title}</div>
                  <div className="mt-1 text-sm text-emerald-50/80">{desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] bg-white/92 p-6 shadow-2xl ring-1 ring-emerald-100 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm  uppercase font-bold tracking-[0.18em] text-green-100">
                  Smart filters
                </p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  Start with your location or choose manually
                </h2>
              </div>
              <Filter className="h-6 w-6 text-slate-900" />
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950">
                  Location mode
                  <select
                    {...register('locationMode')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="device">Use device location</option>
                    <option value="manual">Select manually</option>
                  </select>
                </label>

                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950">
                  District
                  <select
                    {...register('district')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="">All districts</option>
                    {[...new Set(markets.map((market) => market.district))]
                      .sort()
                      .map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950">
                  Market / Mandi
                  <select
                    {...register('market')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="">Choose a market</option>
                    {filteredMarkets.map((market) => (
                      <option key={market._id} value={market._id}>
                        {market.name} ({market.district})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950">
                  Crop category
                  <select
                    {...register('category')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950 md:col-span-2">
                  Crop
                  <select
                    {...register('crop')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="">Choose a crop</option>
                    {filteredCrops.map((crop) => (
                      <option key={crop._id} value={crop._id}>
                        {crop.name} • {crop.category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm font-medium text-emerald-950 md:col-span-2">
                  Time range
                  <select
                    {...register('days')}
                    className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2"
                  >
                    <option value="7">Last 7 days</option>
                    <option value="30">Last 30 days</option>
                    <option value="45">Last 45 days</option>
                  </select>
                </label>
              </div>

              <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
                {geoLoading
                  ? 'Finding markets near your device…'
                  : geoMessage || 'Enable location to show nearby markets first.'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <section id="today" className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-emerald-700">
                  Today&apos;s prices near you
                </p>
                <h2 className="mt-2 text-2xl font-bold">Latest market price snapshot</h2>
              </div>
              <div className={`rounded-full px-4 py-2 text-sm font-semibold ${badgeClass(latestChange)}`}>
                {latestChange > 0
                  ? 'Upward momentum'
                  : latestChange < 0
                    ? 'Softening today'
                    : 'Stable today'}
              </div>
            </div>

            {loading ? (
              <div className="py-20">
                <Loader />
              </div>
            ) : selectedPrice ? (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-lime-700 p-6 text-white md:col-span-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-emerald-100">Current price</p>
                      <p className="mt-4 text-5xl font-bold">
                        ₹{Number(selectedPrice.price).toFixed(2)}
                      </p>
                      <p className="mt-3 text-sm text-emerald-100">
                        {selectedPrice.cropId?.name} in {selectedPrice.marketId?.name},{' '}
                        {selectedPrice.marketId?.district}
                      </p>
                    </div>
                    {latestChange >= 0 ? (
                      <TrendingUp className="h-10 w-10 text-lime-200" />
                    ) : (
                      <TrendingDown className="h-10 w-10 text-rose-200" />
                    )}
                  </div>

                  <div className="mt-8 grid gap-3 sm:grid-cols-3">
                    <Metric label="Category" value={selectedPrice.cropId?.category || '—'} />
                    <Metric label="Unit" value={selectedPrice.cropId?.unit || 'kg'} />
                    <Metric
                      label="Updated"
                      value={new Date(selectedPrice.date).toLocaleDateString('en-IN')}
                    />
                  </div>
                </div>

                <div className="space-y-4 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
                  <div>
                    <p className="text-sm font-medium text-emerald-700">Alert preview</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">
                      {alertPreview?.direction || 'stable'}
                    </p>
                  </div>

                  <p className="text-sm text-slate-700">
                    {alertPreview?.message ||
                      'Select a crop and market to get tomorrow-style price alert previews.'}
                  </p>

                  <button
                    onClick={() => toggleFavorite(selectedPrice.cropId)}
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-900 px-4 py-2 text-sm font-medium text-white"
                  >
                    <BellRing className="h-4 w-4" />
                    {favorites.some((item) => item._id === selectedPrice.cropId?._id)
                      ? 'Saved in favorites'
                      : 'Save crop'}
                  </button>
                </div>
              </div>
            ) : (
              <EmptyPanel message="Choose a crop and a mandi to see the latest market price, trend, and alert preview." />
            )}
          </div>

          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Compass className="h-5 w-5 text-emerald-700" />
              <h3 className="text-xl font-semibold">Nearby market highlights</h3>
            </div>

            <div className="mt-4 space-y-3">
              {overview.marketHighlights?.slice(0, 5).map((item, index) => (
                <div
                  key={`${item.marketName}-${item.cropName}-${index}`}
                  className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{item.marketName}</p>
                      <p className="text-sm text-slate-600">
                        {item.district} • {item.cropName}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-emerald-800">
                      ₹{Number(item.price).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.25fr,0.75fr]">
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-emerald-700">
                  Trend analytics
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  Historical price movement and clarity for all crops
                </h2>
              </div>
              <LineChartIcon className="h-5 w-5 text-emerald-700" />
            </div>

            <div className="mt-6">
              <PriceChart data={chartData} type="area" secondaryKey="forecast" />
            </div>
          </div>

          <div id="insights" className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Sprout className="h-5 w-5 text-emerald-700" />
              <h3 className="text-xl font-semibold">Trending crops overview</h3>
            </div>

            <div className="mt-4 space-y-3">
              {overview.trendOverview?.map((item) => (
                <button
                  key={item._id}
                  onClick={() => {
                    const crop = crops.find((entry) => entry.name === item.cropName);
                    if (crop) {
                      setValue('crop', crop._id);
                      if (!selectedCategory) setValue('category', crop.category);
                    }
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-emerald-100 px-4 py-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.cropName}</p>
                    <p className="text-sm text-slate-600">{item.category}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-emerald-800">
                      ₹{Number(item.latestPrice).toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Avg ₹{Number(item.avgPrice).toFixed(2)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="prediction" className="grid gap-6 lg:grid-cols-[0.9fr,1.1fr]">
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <h2 className="text-2xl font-bold">AI assistant forecast</h2>
            </div>

            {prediction ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-5 ring-1 ring-amber-100">
                  <p className="text-sm font-medium uppercase tracking-[0.18em] text-amber-700">
                    Prediction summary
                  </p>
                  <p className="mt-3 text-3xl font-bold text-slate-900">{prediction.trend}</p>
                  <p className="mt-2 text-sm text-slate-700">{prediction.explanation}</p>
                  <p className="mt-3 text-sm text-slate-600">
                    Confidence:{' '}
                    <span className="font-semibold capitalize">{prediction.confidence}</span>
                  </p>
                </div>

                <div className="space-y-3">
                  {prediction.predictions.map((entry) => (
                    <div
                      key={entry.date}
                      className="flex items-center justify-between rounded-2xl border border-emerald-100 px-4 py-3"
                    >
                      <div>
                        <p className="font-medium">
                          {new Date(entry.date).toLocaleDateString('en-IN')}
                        </p>
                        <p className="text-sm text-slate-500">Expected mandi price</p>
                      </div>
                      <span className="text-lg font-semibold text-emerald-800">
                        ₹{Number(entry.price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyPanel message="Pick a crop and market to forecast the next 7 days using the built-in trend model." />
            )}
          </div>

          <div className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-emerald-700">
                  Saved notifications
                </p>
                <h2 className="mt-2 text-2xl font-bold">Tomorrow price-alert watchlist</h2>
              </div>
              <BellRing className="h-5 w-5 text-emerald-700" />
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {(alerts.length ? alerts : [{ cropId: selectedCrop, marketId: selectedMarket }])
                .filter(Boolean)
                .slice(0, 4)
                .map((entry, index) => {
                  const crop = crops.find((item) => item._id === entry.cropId);
                  const market = markets.find((item) => item._id === entry.marketId);

                  return (
                    <div
                      key={`${entry.cropId}-${entry.marketId}-${index}`}
                      className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-5"
                    >
                      <p className="text-sm font-medium uppercase tracking-[0.18em] text-emerald-700">
                        Alert #{index + 1}
                      </p>
                      <h3 className="mt-3 text-xl font-semibold text-slate-900">
                        {crop?.name || 'Selected crop'}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {market?.name || 'Selected market'} • {market?.district || 'Telangana'}
                      </p>
                      <p className="mt-4 text-sm text-slate-700">
                        When a farmer checks today&apos;s price, the app stores that crop-market
                        pair locally. Next time fresh data is loaded, the UI compares the latest
                        and previous market rate and shows whether the price increased, decreased,
                        or stayed stable.
                      </p>
                    </div>
                  );
                })}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          {overview.cards?.map((card) => (
            <article
              key={card._id}
              className="rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.18em] text-emerald-700">
                    {card.crop?.category}
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-slate-900">{card.crop?.name}</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {card.market?.name} • {card.market?.district}
                  </p>
                </div>

                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${badgeClass(card.change)}`}>
                  {card.change > 0 ? '+' : ''}
                  {card.change}
                </span>
              </div>

              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-sm text-slate-500">Current mandi price</p>
                  <p className="text-4xl font-bold text-emerald-800">
                    ₹{Number(card.price).toFixed(2)}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setValue('market', card.market?._id);
                    setValue('crop', card.crop?._id);
                    setValue('category', card.crop?.category || '');
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-900 px-4 py-2 text-sm font-semibold text-white"
                >
                  View details <MoveRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/10 backdrop-blur-sm">
      <p className="text-xs uppercase tracking-[0.18em] text-emerald-100">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function EmptyPanel({ message }) {
  return (
    <div className="mt-6 rounded-3xl border border-dashed border-emerald-200 bg-emerald-50/60 px-6 py-10 text-center text-slate-600">
      <MapPin className="mx-auto h-8 w-8 text-emerald-700" />
      <p className="mt-3 text-sm leading-6">{message}</p>
    </div>
  );
}