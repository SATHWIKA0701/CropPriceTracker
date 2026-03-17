import express from 'express';
import {
  getPrices,
  getTodayPrice,
  getPriceHistory,
  getOverview,
  getPrediction,
  getAlertPreview,
  createPrice,
  updatePrice,
  deletePrice,
  getPriceStats,
} from '../controllers/priceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();
router.get('/', getPrices);
router.get('/overview', getOverview);
router.get('/stats', getPriceStats);
router.get('/predict/:marketId/:cropId', getPrediction);
router.get('/alerts/:marketId/:cropId', getAlertPreview);
router.get('/today/:marketId/:cropId', getTodayPrice);
router.get('/history/:marketId/:cropId/:days', getPriceHistory);
router.post('/', protect, authorize('admin'), createPrice);
router.put('/:id', protect, authorize('admin'), updatePrice);
router.delete('/:id', protect, authorize('admin'), deletePrice);

export default router;
