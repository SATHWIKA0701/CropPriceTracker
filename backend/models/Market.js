import mongoose from 'mongoose';

const marketSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide market name'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'Please provide state'],
      trim: true,
    },
    district: {
      type: String,
      required: [true, 'Please provide district'],
      trim: true,
    },
    mandal: {
      type: String,
      trim: true,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

marketSchema.index({ state: 1, district: 1, mandal: 1, name: 1 });

const Market = mongoose.model('Market', marketSchema);
export default Market;
