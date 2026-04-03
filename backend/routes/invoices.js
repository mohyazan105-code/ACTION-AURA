const express = require('express');
const router  = express.Router();
const { getInvoices, getInvoice, createInvoice, updateInvoice, deleteInvoice } = require('../controllers/invoiceController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

const readRoles  = ['admin', 'sales_manager', 'accountant', 'operations_manager'];
const writeRoles = ['admin', 'sales_manager', 'accountant'];

router.route('/')
  .get(authorize(...readRoles), getInvoices)
  .post(authorize(...writeRoles), createInvoice);

router.route('/:id')
  .get(authorize(...readRoles), getInvoice)
  .put(authorize(...writeRoles), updateInvoice)
  .delete(authorize('admin'), deleteInvoice);

module.exports = router;
