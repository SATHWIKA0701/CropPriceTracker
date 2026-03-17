import Market from '../models/Market.js';

const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

export const getMarkets = async (req, res) => {
  try {
    const { state, district, mandal, search, page = 1, limit = 50 } = req.query;

    const filter = {};
    if (state) filter.state = state;
    if (district) filter.district = district;
    if (mandal) filter.mandal = mandal;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { district: { $regex: search, $options: 'i' } },
        { mandal: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const markets = await Market.find(filter)
      .skip(skip)
      .limit(Number(limit))
      .sort({ district: 1, mandal: 1, name: 1 });

    const total = await Market.countDocuments(filter);
    const districts = await Market.distinct('district');

    res.status(200).json({
      success: true,
      count: markets.length,
      total,
      districts: districts.sort(),
      markets,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getNearbyMarkets = async (req, res) => {
  try {
    const { lat, lng, limit = 5 } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'lat and lng are required' });
    }

    const markets = await Market.find({ latitude: { $ne: null }, longitude: { $ne: null } });

    const nearbyMarkets = markets
      .map((market) => ({
        ...market.toObject(),
        distanceKm: calculateDistanceKm(Number(lat), Number(lng), market.latitude, market.longitude),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, Number(limit));

    res.status(200).json({ success: true, markets: nearbyMarkets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMarketById = async (req, res) => {
  try {
    const market = await Market.findById(req.params.id);

    if (!market) {
      return res.status(404).json({ success: false, message: 'Market not found' });
    }

    res.status(200).json({ success: true, market });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createMarket = async (req, res) => {
  try {
    const { name, state, district, mandal, latitude, longitude } = req.body;

    if (!name || !state || !district) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const market = await Market.create({
      name,
      state,
      district,
      mandal,
      latitude: latitude === '' || latitude === undefined ? null : Number(latitude),
      longitude: longitude === '' || longitude === undefined ? null : Number(longitude),
    });

    res.status(201).json({ success: true, market });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMarket = async (req, res) => {
  try {
    const updates = { ...req.body };
    if ('latitude' in updates) {
      updates.latitude = updates.latitude === '' || updates.latitude === null ? null : Number(updates.latitude);
    }
    if ('longitude' in updates) {
      updates.longitude = updates.longitude === '' || updates.longitude === null ? null : Number(updates.longitude);
    }

    let market = await Market.findById(req.params.id);

    if (!market) {
      return res.status(404).json({ success: false, message: 'Market not found' });
    }

    market = await Market.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, market });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMarket = async (req, res) => {
  try {
    const market = await Market.findByIdAndDelete(req.params.id);

    if (!market) {
      return res.status(404).json({ success: false, message: 'Market not found' });
    }

    res.status(200).json({ success: true, message: 'Market deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
