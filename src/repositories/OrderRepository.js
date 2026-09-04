const BaseRepository = require('./BaseRepository');
const Order = require('../models/Order');

class OrderRepository extends BaseRepository {
  constructor() {
    super(Order);
  }

  async findByOrderNumber(orderNumber) {
    return this.model.findOne({ orderNumber })
      .populate('customer', 'name phone email avatar')
      .populate('employee', 'name phone avatar')
      .populate('address')
      .populate('items.service', 'name nameAr')
      .lean();
  }

  async getCustomerOrders(customerId, options = {}) {
    return this.findAll({ customer: customerId }, {
      ...options,
      populate: [
        { path: 'items.service', select: 'name nameAr image serviceType' },
        { path: 'employee', select: 'name phone avatar' },
        { path: 'address' },
      ],
    });
  }

  async getEmployeeOrders(employeeId, filter = {}, options = {}) {
    return this.findAll({ employee: employeeId, ...filter }, {
      ...options,
      populate: [
        { path: 'customer', select: 'name phone avatar' },
        { path: 'items.service', select: 'name nameAr image serviceType' },
        { path: 'address' },
      ],
    });
  }

  async getEmployeeTodayOrders(employeeId) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return this.model.find({
      employee: employeeId,
      scheduledDate: { $gte: start, $lte: end },
    }).populate('customer', 'name phone avatar').populate('address').lean();
  }

  async getRevenueStats(startDate, endDate) {
    return this.model.aggregate([
      {
        $match: {
          status: { $in: ['completed', 'confirmed'] },
          paymentStatus: 'paid',
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
  }

  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [totalOrders, todayOrders, pendingOrders, completedThisMonth, revenueThisMonth] = await Promise.all([
      this.model.countDocuments(),
      this.model.countDocuments({ createdAt: { $gte: today } }),
      this.model.countDocuments({ status: 'pending' }),
      this.model.countDocuments({ status: 'completed', createdAt: { $gte: monthStart } }),
      this.model.aggregate([
        { $match: { status: 'completed', paymentStatus: 'paid', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
    ]);

    return {
      totalOrders,
      todayOrders,
      pendingOrders,
      completedThisMonth,
      revenueThisMonth: revenueThisMonth[0]?.total || 0,
    };
  }

  async getOrdersByServiceType() {
    return this.model.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.serviceType', count: { $sum: 1 }, revenue: { $sum: '$items.totalPrice' } } },
      { $sort: { count: -1 } },
    ]);
  }
}

module.exports = new OrderRepository();
