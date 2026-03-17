import Price from '../models/Price.js';
import Crop from '../models/Crop.js';
import Market from '../models/Market.js';
import mongoose from 'mongoose';

const normalizeDate = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const computePrediction = (history, daysAhead = 7) => {
  if (!history.length) return { predictions: [], trend: 'stable', confidence: 'low', explanation: 'Not enough data.' };

  const series = history.map((item, index) => ({ x: index + 1, y: Number(item.price) }));
  const n = series.length;
  const sumX = series.reduce((acc, point) => acc + point.x, 0);
  const sumY = series.reduce((acc, point) => acc + point.y, 0);
  const sumXY = series.reduce((acc, point) => acc + point.x * point.y, 0);
  const sumXX = series.reduce((acc, point) => acc + point.x * point.x, 0);

  const denominator = n * sumXX - sumX * sumX;
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  const predictions = Array.from({ length: daysAhead }, (_, idx) => {
    const x = n + idx + 1;
    const predicted = Math.max(intercept + slope * x, 1);
    const date = new Date(history[history.length - 1].date);
    date.setDate(date.getDate() + idx + 1);
    return {
      date,
      price: Number(predicted.toFixed(2)),
    };
  });

  const trend = slope > 3 ? 'rising' : slope < -3 ? 'falling' : 'stable';
  const confidence = history.length >= 20 ? 'medium' : 'low';
  const explanation =
    trend === 'rising'
      ? 'Recent prices show a positive movement, so the model expects a gradual increase.'
      : trend === 'falling'
        ? 'Recent prices have softened, so the model projects a mild decline.'
        : 'Recent prices are moving within a narrow range, so the model expects stability.';

  return { predictions, trend, confidence, explanation };
};

export const getPrices = async (req, res) => {
  try {
    const { marketId, cropId, district, category, page = 1, limit = 100 } = req.query;

    const filter = {};
    if (marketId) filter.marketId = marketId;
    if (cropId) filter.cropId = cropId;

    if (district || category) {
      const [marketIds, cropIds] = await Promise.all([
        district ? Market.find({ district }).distinct('_id') : null,
        category ? Crop.find({ category }).distinct('_id') : null,
      ]);
      if (marketIds) filter.marketId = { $in: marketIds };
      if (cropIds) filter.cropId = { $in: cropIds };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const prices = await Price.find(filter)
      .populate('marketId', 'name district state mandal latitude longitude')
      .populate('cropId', 'name category unit')
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Price.countDocuments(filter);

    res.status(200).json({ success: true, count: prices.length, total, prices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTodayPrice = async (req, res) => {
  try {
    const { marketId, cropId } = req.params;

    const price = await Price.findOne({ marketId, cropId })
      .populate('marketId', 'name district state mandal latitude longitude')
      .populate('cropId', 'name category unit')
      .sort({ date: -1 });

    if (!price) {
      return res.status(404).json({ success: false, message: 'Price data not available' });
    }

    res.status(200).json({ success: true, price });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPriceHistory = async (req, res) => {
  try {
    const { marketId, cropId, days } = req.params;
    const numDays = parseInt(days, 10) || 30;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - numDays);
    startDate.setHours(0, 0, 0, 0);

    const prices = await Price.find({ marketId, cropId, date: { $gte: startDate } })
      .populate('marketId', 'name district state mandal')
      .populate('cropId', 'name category unit')
      .sort({ date: 1 });

    res.status(200).json({ success: true, count: prices.length, prices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOverview = async (req, res) => {
  try {
    const { district, marketId, category } = req.query;
    const latestDateDoc = await Price.findOne().sort({ date: -1 }).select('date');
    if (!latestDateDoc) {
      return res.status(200).json({ success: true, latestDate: null, cards: [], marketHighlights: [], trendOverview: [] });
    }

    const latestDate = normalizeDate(latestDateDoc.date);
    const previousDate = new Date(latestDate);
    previousDate.setDate(previousDate.getDate() - 1);

    const marketFilter = {};
    if (district) marketFilter.district = district;
    if (marketId) marketFilter._id = new mongoose.Types.ObjectId(marketId);
    const cropFilter = {};
    if (category) cropFilter.category = category;

    const [marketIds, cropIds] = await Promise.all([
      Object.keys(marketFilter).length ? Market.find(marketFilter).distinct('_id') : Market.distinct('_id'),
      Object.keys(cropFilter).length ? Crop.find(cropFilter).distinct('_id') : Crop.distinct('_id'),
    ]);

    const baseMatch = { marketId: { $in: marketIds }, cropId: { $in: cropIds } };

    const [latestPrices, previousPrices] = await Promise.all([
      Price.find({ ...baseMatch, date: latestDate })
        .populate('marketId', 'name district mandal')
        .populate('cropId', 'name category unit')
        .sort({ price: -1 }),
      Price.find({ ...baseMatch, date: previousDate }).populate('cropId', 'name'),
    ]);

    const previousMap = new Map(previousPrices.map((item) => [`${item.marketId}-${item.cropId}`, item]));

    const cards = latestPrices.slice(0, 6).map((item) => {
      const previous = previousMap.get(`${item.marketId._id ?? item.marketId}-${item.cropId._id ?? item.cropId}`);
      const change = previous ? Number((item.price - previous.price).toFixed(2)) : 0;
      return {
        _id: item._id,
        market: item.marketId,
        crop: item.cropId,
        price: item.price,
        date: item.date,
        change,
      };
    });

    const marketHighlights = latestPrices.slice(0, 8).map((item) => ({
      marketName: item.marketId?.name,
      district: item.marketId?.district,
      cropName: item.cropId?.name,
      category: item.cropId?.category,
      price: item.price,
      date: item.date,
    }));

    const trendOverview = await Price.aggregate([
      { $match: { ...baseMatch, date: { $gte: new Date(latestDate.getTime() - 6 * 24 * 60 * 60 * 1000) } } },
      { $lookup: { from: 'crops', localField: 'cropId', foreignField: '_id', as: 'crop' } },
      { $unwind: '$crop' },
      {
        $group: {
          _id: '$cropId',
          cropName: { $first: '$crop.name' },
          category: { $first: '$crop.category' },
          avgPrice: { $avg: '$price' },
          latestPrice: { $last: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
      { $sort: { latestPrice: -1 } },
      { $limit: 10 },
    ]);

    res.status(200).json({
      success: true,
      latestDate,
      cards,
      marketHighlights,
      trendOverview,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPrediction = async (req, res) => {
  try {
    const { marketId, cropId } = req.params;
    const daysAhead = Math.min(Number(req.query.daysAhead || 7), 14);

    const history = await Price.find({ marketId, cropId }).sort({ date: 1 }).limit(45).populate('cropId', 'name category unit').populate('marketId', 'name district');
    if (!history.length) {
      return res.status(404).json({ success: false, message: 'Not enough price data to predict' });
    }

    const prediction = computePrediction(history, daysAhead);
    res.status(200).json({
      success: true,
      crop: history[history.length - 1].cropId,
      market: history[history.length - 1].marketId,
      history,
      ...prediction,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAlertPreview = async (req, res) => {
  try {
    const { marketId, cropId } = req.params;
    const items = await Price.find({ marketId, cropId }).sort({ date: -1 }).limit(2).populate('cropId', 'name unit').populate('marketId', 'name district');
    if (!items.length) {
      return res.status(404).json({ success: false, message: 'No price data found for this crop and market' });
    }
    const latest = items[0];
    const previous = items[1] || items[0];
    const difference = Number((latest.price - previous.price).toFixed(2));
    const direction = difference > 0 ? 'increased' : difference < 0 ? 'decreased' : 'remained stable';
    const message = difference === 0
      ? `${latest.cropId.name} price in ${latest.marketId.name} remained stable at ₹${latest.price.toFixed(2)}.`
      : `${latest.cropId.name} price in ${latest.marketId.name} has ${direction} by ₹${Math.abs(difference).toFixed(2)} compared to the previous day.`;

    res.status(200).json({ success: true, latest, previous, difference, direction, message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createPrice = async (req, res) => {
  try {
    const { marketId, cropId, date, price } = req.body;
    if (!marketId || !cropId || !date || price === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const normalizedDate = normalizeDate(date);

    const priceEntry = await Price.create({ marketId, cropId, date: normalizedDate, price });
    res.status(201).json({ success: true, price: priceEntry });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Price already exists for this market, crop and date' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePrice = async (req, res) => {
  try {
    let priceDoc = await Price.findById(req.params.id);
    if (!priceDoc) {
      return res.status(404).json({ success: false, message: 'Price not found' });
    }

    const updates = { ...req.body };
    if (updates.date) updates.date = normalizeDate(updates.date);

    priceDoc = await Price.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.status(200).json({ success: true, price: priceDoc });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Price already exists for this market, crop and date' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePrice = async (req, res) => {
  try {
    const price = await Price.findByIdAndDelete(req.params.id);
    if (!price) {
      return res.status(404).json({ success: false, message: 'Price not found' });
    }
    res.status(200).json({ success: true, message: 'Price deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPriceStats = async (req, res) => {
  try {
    const { marketId, cropId, days } = req.query;
    if (!marketId || !cropId) {
      return res.status(400).json({ success: false, message: 'marketId and cropId are required' });
    }
    const numDays = parseInt(days, 10) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - numDays);
    startDate.setHours(0, 0, 0, 0);

    const stats = await Price.aggregate([
      {
        $match: {
          marketId: new mongoose.Types.ObjectId(marketId),
          cropId: new mongoose.Types.ObjectId(cropId),
          date: { $gte: startDate },
        },
      },
      { $sort: { date: 1 } },
      {
        $group: {
          _id: null,
          avg: { $avg: '$price' },
          min: { $min: '$price' },
          max: { $max: '$price' },
          latest: { $last: '$price' },
          previous: { $first: '$price' },
        },
      },
    ]);

    res.status(200).json({ success: true, stats: stats[0] || { avg: 0, min: 0, max: 0, latest: 0, previous: 0 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
