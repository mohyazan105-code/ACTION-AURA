const express = require('express');
const router  = express.Router();
const { getClients, getClient, createClient, updateClient, deleteClient } = require('../controllers/clientController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(protect);

const readRoles  = ['admin', 'sales_manager', 'accountant', 'customer_support', 'operations_manager'];
const writeRoles = ['admin', 'sales_manager'];

router.route('/')
  .get(authorize(...readRoles), getClients)
  .post(authorize(...writeRoles), createClient);

router.route('/:id')
  .get(authorize(...readRoles), getClient)
  .put(authorize(...writeRoles), updateClient)
  .delete(authorize('admin'), deleteClient);

module.exports = router;
