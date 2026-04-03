const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const Client  = require('../models/Client');
const Invoice = require('../models/Invoice');
const User    = require('../models/User');

router.use(protect);

// GET /api/dashboard
router.get(
  '/',
  authorize('admin', 'sales_manager', 'accountant', 'operations_manager'),
  async (req, res, next) => {
    try {
      const now   = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);   // first of month
      const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevEnd   = new Date(now.getFullYear(), now.getMonth(), 0);

      const [
        totalClients,
        totalInvoices,
        revenueAgg,
        paidInvoices,
        overdueInvoices,
        totalUsers,
        monthlyRevAgg,
        prevMonthRevAgg,
        recentInvoices,
        recentClients,
        statusBreakdown,
        monthlyTrend,
      ] = await Promise.all([
        Client.countDocuments(),
        Invoice.countDocuments(),
        Invoice.aggregate([
          { $match: { status: { $in: ['paid', 'sent'] } } },
          { $group: { _id: null, total: { $sum: '$total' } } },
        ]),
        Invoice.countDocuments({ status: 'paid' }),
        Invoice.countDocuments({ status: 'overdue' }),
        User.countDocuments(),
        Invoice.aggregate([
          { $match: { createdAt: { $gte: start }, status: { $in: ['paid', 'sent'] } } },
          { $group: { _id: null, total: { $sum: '$total' } } },
        ]),
        Invoice.aggregate([
          { $match: { createdAt: { $gte: prevStart, $lte: prevEnd }, status: { $in: ['paid', 'sent'] } } },
          { $group: { _id: null, total: { $sum: '$total' } } },
        ]),
        Invoice.find().sort({ createdAt: -1 }).limit(5).populate('client', 'name'),
        Client.find().sort({ createdAt: -1 }).limit(5),
        Invoice.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$total' } } },
        ]),
        // Last 6 months trend
        Invoice.aggregate([
          {
            $match: {
              createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) },
              status: { $in: ['paid', 'sent'] },
            },
          },
          {
            $group: {
              _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
              revenue: { $sum: '$total' },
              count:   { $sum: 1 },
            },
          },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
        ]),
      ]);

      const totalRevenue    = revenueAgg[0]?.total || 0;
      const monthRevenue    = monthlyRevAgg[0]?.total || 0;
      const prevMonthRevenue= prevMonthRevAgg[0]?.total || 0;
      const revenueGrowth   = prevMonthRevenue
        ? (((monthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100).toFixed(1)
        : null;

      const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const trend  = monthlyTrend.map((m) => ({
        month:   MONTHS[m._id.month - 1],
        revenue: m.revenue,
        invoices: m.count,
      }));

      res.json({
        success: true,
        metrics: {
          totalClients,
          totalInvoices,
          totalRevenue,
          paidInvoices,
          overdueInvoices,
          totalUsers,
          monthRevenue,
          prevMonthRevenue,
          revenueGrowth,
        },
        recentInvoices,
        recentClients,
        statusBreakdown,
        monthlyTrend: trend,
      });
    } catch (err) { next(err); }
  }
);

module.exports = router;
