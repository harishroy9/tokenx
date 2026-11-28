const { pool } = require('../config/db');

/**
 * GET /api/services
 * Returns a list of all active services
 */
const getAllServices = async (req, res, next) => {
  try {
    const [services] = await pool.query(
      'SELECT id, name, description, average_service_time FROM services WHERE is_active = TRUE'
    );

    return res.status(200).json({
      success: true,
      data: services
    });

  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/services/:id
 * Returns a single service by ID
 */
const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [services] = await pool.query(
      'SELECT id, name, description, average_service_time FROM services WHERE id = ? AND is_active = TRUE',
      [id]
    );

    if (services.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: services[0]
    });

  } catch (error) {
    next(error);
  }
};

module.exports = { getAllServices, getServiceById };
