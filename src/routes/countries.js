const express = require('express');
const router = express.Router();

const countryController = require('../controllers/countryController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validation');
const {
  createCountrySchema,
  updateCountrySchema,
  getCountriesSchema,
  idSchema
} = require('../validators/countryValidators');

// Get all countries (accessible to all authenticated users)
router.get('/',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(getCountriesSchema),
  countryController.getAllCountries
);

// Get single country by ID
router.get('/:id',
  authenticate,
  authorize(['student', 'agent', 'operations', 'manager', 'admin', 'superadmin']),
  validate(idSchema),
  countryController.getCountryById
);

// Create new country (admin only)
router.post('/',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(createCountrySchema),
  countryController.createCountry
);

// Update country (admin only)
router.put('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  validate(updateCountrySchema),
  countryController.updateCountry
);

// Delete country (admin only)
router.delete('/:id',
  authenticate,
  authorize(['admin', 'superadmin']),
  validate(idSchema),
  countryController.deleteCountry
);

module.exports = router;