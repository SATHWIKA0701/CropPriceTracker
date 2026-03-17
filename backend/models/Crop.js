import mongoose from 'mongoose';

export const CROP_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Grains',
  'Flowers',
  'Cereals',
  'Pulses',
  'Spices',
  'Oil Seeds',
  'Leafy Vegetables',
  'Other',
];

const cropSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide crop name'],
      trim: true,
      unique: true,
    },
    category: {
      type: String,
      enum: CROP_CATEGORIES,
      required: [true, 'Please provide crop category'],
    },
    unit: {
      type: String,
      default: 'kg',
    },
  },
  { timestamps: true }
);

cropSchema.index({ category: 1, name: 1 });

const Crop = mongoose.model('Crop', cropSchema);
export default Crop;
