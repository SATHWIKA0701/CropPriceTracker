import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import axios from '../api/axios';
import Sidebar from '../components/Sidebar';
import Loader from '../components/Loader';
import { Trash2, Edit2, Plus } from 'lucide-react';

export default function ManagePrices() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const [prices, setPrices] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [marketsRes, cropsRes] = await Promise.all([
        axios.get('/markets?limit=100'),
        axios.get('/crops?limit=100'),
      ]);

      setMarkets(marketsRes.data.markets || []);
      setCrops(cropsRes.data.crops || []);

      await fetchPrices();
    } catch (error) {
      console.error('Error fetching data:', error);
      setMessage('Error fetching data');
    } finally {
      setLoading(false);
    }
  };

  const fetchPrices = async () => {
    try {
      const { data } = await axios.get('/price?limit=100');
      setPrices(data.prices || []);
    } catch (error) {
      console.error('Error fetching prices:', error);
      setMessage('Error fetching prices');
    }
  };

  const onSubmit = async (formData) => {
    try {
      const submitData = {
        ...formData,
        date: new Date(formData.date).toISOString(),
        price: Number(formData.price),
      };

      if (editingId) {
        await axios.put(`/price/${editingId}`, submitData);
        setMessage('Price updated successfully');
        setEditingId(null);
      } else {
        await axios.post('/price', submitData);
        setMessage('Price added successfully');
      }

      reset();
      setShowForm(false);
      await fetchPrices();
    } catch (error) {
      console.error('Error saving price:', error);
      setMessage(error.response?.data?.message || 'Error saving price');
    }
  };

  const handleEdit = (price) => {
    const formData = {
      marketId: price.marketId?._id || '',
      cropId: price.cropId?._id || '',
      date: new Date(price.date).toISOString().split('T')[0],
      price: price.price,
    };

    setEditingId(price._id);
    reset(formData);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this price entry?')) {
      try {
        await axios.delete(`/price/${id}`);
        setMessage('Price deleted successfully');
        await fetchPrices();
      } catch (error) {
        console.error('Error deleting price:', error);
        setMessage(error.response?.data?.message || 'Error deleting price');
      }
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-800">Manage Prices</h1>
            <button
              onClick={() => {
                setShowForm(!showForm);
                setEditingId(null);
                reset();
              }}
              className="flex items-center space-x-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              <Plus size={20} />
              <span>Add Price</span>
            </button>
          </div>

          {message && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-700">
              {message}
            </div>
          )}

          {showForm && (
            <div className="mb-8 rounded-lg bg-white p-6 shadow-lg">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Market
                    </label>
                    <select
                      {...register('marketId', { required: 'Market is required' })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
                    >
                      <option value="">Select Market</option>
                      {markets.map((market) => (
                        <option key={market._id} value={market._id}>
                          {market.name}
                        </option>
                      ))}
                    </select>
                    {errors.marketId && (
                      <p className="text-sm text-red-600">{errors.marketId.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Crop
                    </label>
                    <select
                      {...register('cropId', { required: 'Crop is required' })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
                    >
                      <option value="">Select Crop</option>
                      {crops.map((crop) => (
                        <option key={crop._id} value={crop._id}>
                          {crop.name}
                        </option>
                      ))}
                    </select>
                    {errors.cropId && (
                      <p className="text-sm text-red-600">{errors.cropId.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Date
                    </label>
                    <input
                      type="date"
                      {...register('date', { required: 'Date is required' })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
                    />
                    {errors.date && (
                      <p className="text-sm text-red-600">{errors.date.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Price (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('price', {
                        required: 'Price is required',
                        min: { value: 0, message: 'Price must be positive' },
                      })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
                    />
                    {errors.price && (
                      <p className="text-sm text-red-600">{errors.price.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-green-600 px-6 py-2 text-white hover:bg-green-700"
                  >
                    {editingId ? 'Update' : 'Add'} Price
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                      reset();
                    }}
                    className="rounded-lg bg-gray-400 px-6 py-2 text-white hover:bg-gray-500"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <Loader />
          ) : (
            <div className="overflow-hidden rounded-lg bg-white shadow-lg">
              <table className="w-full">
                <thead className="border-b bg-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Market
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Crop
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Price (₹)
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {prices.length > 0 ? (
                    prices.map((price) => (
                      <tr key={price._id} className="border-b hover:bg-gray-50">
                        <td className="px-6 py-4 text-gray-800">
                          {price.marketId?.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-gray-800">
                          {price.cropId?.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-gray-800">
                          {new Date(price.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-800">
                          ₹{Number(price.price).toFixed(2)}
                        </td>
                        <td className="space-x-2 px-6 py-4">
                          <button
                            onClick={() => handleEdit(price)}
                            className="inline-flex items-center space-x-1 rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                          >
                            <Edit2 size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDelete(price._id)}
                            className="inline-flex items-center space-x-1 rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-6 py-6 text-center text-gray-500">
                        No price entries found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}