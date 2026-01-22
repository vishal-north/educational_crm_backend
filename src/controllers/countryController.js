const countryService = require('../services/countryService');
const { createSuccessResponse } = require('../utils/responses');

const getAllCountries = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      minUniversities: req.query.minUniversities,
      maxUniversities: req.query.maxUniversities
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10
    };

    const result = await countryService.getAllCountries(filters, pagination, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Countries retrieved successfully',
      result
    ));
  } catch (error) {
    next(error);
  }
};

const getCountryById = async (req, res, next) => {
  try {
    const country = await countryService.getCountryById(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Country retrieved successfully',
      country
    ));
  } catch (error) {
    next(error);
  }
};

const createCountry = async (req, res, next) => {
  try {
    const country = await countryService.createCountry(req.body, req.user, req);

    res.status(201).json(createSuccessResponse(
      'Country created successfully',
      country
    ));
  } catch (error) {
    next(error);
  }
};

const updateCountry = async (req, res, next) => {
  try {
    const country = await countryService.updateCountry(req.params.id, req.body, req.user, req);

    res.status(200).json(createSuccessResponse(
      'Country updated successfully',
      country
    ));
  } catch (error) {
    next(error);
  }
};

const deleteCountry = async (req, res, next) => {
  try {
    const result = await countryService.deleteCountry(req.params.id, req.user, req);

    res.status(200).json(createSuccessResponse(
      result.message,
      null
    ));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCountries,
  getCountryById,
  createCountry,
  updateCountry,
  deleteCountry
};