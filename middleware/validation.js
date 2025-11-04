import { body, validationResult } from 'express-validator';

// Validation middleware
export const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

// Employee validation rules
export const employeeRules = [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('department_id').isInt().withMessage('Valid department ID is required'),
    body('branch_id').isInt().withMessage('Valid branch ID is required'),
    body('password').notEmpty().withMessage('Password is required'),
    body('role').notEmpty().withMessage('Role is required')
];

// Asset validation rules
export const assetRules = [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('status').trim().notEmpty().withMessage('Status is required'),
    body('department_id').isInt().withMessage('Valid department ID is required'),
    body('branch_id').isInt().withMessage('Valid branch ID is required')
];

// Order validation rules
export const orderRules = [
    body('order_date').isISO8601().withMessage('Valid date is required'),
    body('department_id').isInt().withMessage('Valid department ID is required'),
    body('requested_by').isInt().withMessage('Valid employee ID is required'),
    body('supplier_id').isInt().withMessage('Valid supplier ID is required'),
    body('items').isArray().withMessage('Items must be an array'),
    body('items.*.supply_id').isInt().withMessage('Valid supply ID is required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];
