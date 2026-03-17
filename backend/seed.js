import dotenv from 'dotenv';
import User from './models/User.js';
import Market from './models/Market.js';
import Crop from './models/Crop.js';
import Price from './models/Price.js';
import connectDB from './config/db.js';

dotenv.config();
connectDB();

const marketSeed = [
  { name: 'Bowenpally Market Yard', state: 'Telangana', district: 'Hyderabad', mandal: 'Secunderabad', latitude: 17.4676, longitude: 78.4708 },
  { name: 'Gudimalkapur Rythu Bazaar', state: 'Telangana', district: 'Hyderabad', mandal: 'Asifnagar', latitude: 17.385, longitude: 78.4284 },
  { name: 'Warangal Enamamula Market', state: 'Telangana', district: 'Hanamkonda', mandal: 'Khanapur', latitude: 17.9587, longitude: 79.6011 },
  { name: 'Karimnagar Market Yard', state: 'Telangana', district: 'Karimnagar', mandal: 'Karimnagar', latitude: 18.4386, longitude: 79.1288 },
  { name: 'Nizamabad Market Yard', state: 'Telangana', district: 'Nizamabad', mandal: 'Nizamabad South', latitude: 18.6725, longitude: 78.0941 },
  { name: 'Khammam Market Yard', state: 'Telangana', district: 'Khammam', mandal: 'Khammam Urban', latitude: 17.2473, longitude: 80.1514 },
  { name: 'Mahabubnagar Market Yard', state: 'Telangana', district: 'Mahabubnagar', mandal: 'Mahabubnagar', latitude: 16.7488, longitude: 77.9854 },
  { name: 'Siddipet Agricultural Market', state: 'Telangana', district: 'Siddipet', mandal: 'Siddipet', latitude: 18.1025, longitude: 78.8486 },
  { name: 'Adilabad Market Yard', state: 'Telangana', district: 'Adilabad', mandal: 'Adilabad Urban', latitude: 19.6751, longitude: 78.5339 },
  { name: 'Nalgonda Market Yard', state: 'Telangana', district: 'Nalgonda', mandal: 'Nalgonda', latitude: 17.0575, longitude: 79.2671 },
  { name: 'Jagtial Market Yard', state: 'Telangana', district: 'Jagtial', mandal: 'Jagtial', latitude: 18.7947, longitude: 78.9166 },
  { name: 'Suryapet Market Yard', state: 'Telangana', district: 'Suryapet', mandal: 'Suryapet', latitude: 17.1405, longitude: 79.6203 },
];

const cropSeed = [
  { name: 'Rice', category: 'Cereals', unit: 'quintal' },
  { name: 'Maize', category: 'Cereals', unit: 'quintal' },
  { name: 'Wheat', category: 'Cereals', unit: 'quintal' },
  { name: 'Jowar', category: 'Grains', unit: 'quintal' },
  { name: 'Bajra', category: 'Grains', unit: 'quintal' },
  { name: 'Red Gram', category: 'Pulses', unit: 'quintal' },
  { name: 'Green Gram', category: 'Pulses', unit: 'quintal' },
  { name: 'Black Gram', category: 'Pulses', unit: 'quintal' },
  { name: 'Cotton', category: 'Other', unit: 'quintal' },
  { name: 'Groundnut', category: 'Oil Seeds', unit: 'quintal' },
  { name: 'Sesame', category: 'Oil Seeds', unit: 'quintal' },
  { name: 'Sunflower', category: 'Oil Seeds', unit: 'quintal' },
  { name: 'Turmeric', category: 'Spices', unit: 'quintal' },
  { name: 'Red Chilli', category: 'Spices', unit: 'quintal' },
  { name: 'Coriander', category: 'Spices', unit: 'quintal' },
  { name: 'Tomato', category: 'Vegetables', unit: 'kg' },
  { name: 'Onion', category: 'Vegetables', unit: 'kg' },
  { name: 'Potato', category: 'Vegetables', unit: 'kg' },
  { name: 'Brinjal', category: 'Vegetables', unit: 'kg' },
  { name: 'Okra', category: 'Vegetables', unit: 'kg' },
  { name: 'Spinach', category: 'Leafy Vegetables', unit: 'kg' },
  { name: 'Coriander Leaves', category: 'Leafy Vegetables', unit: 'kg' },
  { name: 'Mango', category: 'Fruits', unit: 'kg' },
  { name: 'Banana', category: 'Fruits', unit: 'dozen' },
  { name: 'Guava', category: 'Fruits', unit: 'kg' },
  { name: 'Marigold', category: 'Flowers', unit: 'kg' },
  { name: 'Jasmine', category: 'Flowers', unit: 'kg' },
];

const basePriceByCategory = {
  Cereals: 2400,
  Grains: 2200,
  Pulses: 6200,
  'Oil Seeds': 5400,
  Spices: 7800,
  Vegetables: 28,
  Fruits: 75,
  Flowers: 110,
  'Leafy Vegetables': 18,
  Other: 6800,
};

const cropBias = {
  Rice: 150,
  Maize: -120,
  Cotton: 300,
  Turmeric: 900,
  'Red Chilli': 1100,
  Tomato: 8,
  Onion: 6,
  Mango: 20,
  Banana: 12,
  Marigold: 35,
};

const seedData = async () => {
  try {
    console.log('Starting database seeding...');
    await Promise.all([User.deleteMany({}), Market.deleteMany({}), Crop.deleteMany({}), Price.deleteMany({})]);

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      role: 'admin',
    });

    const markets = await Market.create(marketSeed);
    const crops = await Crop.create(cropSeed);

    const prices = [];
    for (let i = 45; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      for (const market of markets) {
        const marketFactor = (market.district.length % 5) * 30;
        for (const crop of crops) {
          const basePrice = basePriceByCategory[crop.category] ?? 100;
          const seasonalSwing = Math.sin((45 - i) / 6) * (crop.category === 'Vegetables' || crop.category === 'Fruits' ? 6 : 180);
          const bias = cropBias[crop.name] ?? 0;
          const randomNoise = (Math.random() - 0.5) * (crop.category === 'Vegetables' || crop.category === 'Fruits' ? 5 : 160);
          const value = Math.max(basePrice + marketFactor + bias + seasonalSwing + randomNoise, 5);

          prices.push({
            marketId: market._id,
            cropId: crop._id,
            date,
            price: Number(value.toFixed(2)),
          });
        }
      }
    }

    await Price.insertMany(prices);

    console.log('✅ Database seeded successfully');
    console.log(`Admin: ${admin.email} / admin123`);
    console.log(`Markets: ${markets.length}, Crops: ${crops.length}, Prices: ${prices.length}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
