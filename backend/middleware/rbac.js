/**
 * Role-Based Access Control middleware factory.
 * Usage: authorize('admin', 'sales_manager')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not allowed to access this resource`,
      });
    }

    next();
  };
};

// Permission map per role
const PERMISSIONS = {
  admin: ['read:all', 'write:all', 'delete:all', 'manage:users'],
  sales_manager: ['read:clients', 'write:clients', 'read:invoices', 'write:invoices'],
  accountant: ['read:invoices', 'write:invoices', 'read:clients'],
  customer_support: ['read:clients'],
  operations_manager: ['read:all', 'read:dashboard'],
};

const hasPermission = (role, permission) => {
  const perms = PERMISSIONS[role] || [];
  return perms.includes(permission) || perms.includes('read:all') || perms.includes('write:all');
};

module.exports = { authorize, hasPermission, PERMISSIONS };
