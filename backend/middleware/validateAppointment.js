const mongoose = require('mongoose');
const {
  ALLOWED_SLOTS,
  ALLOWED_VISIT_TYPES,
} = require('../models/Appointment');
const {
  parseUtcMidnight,
  getTodayUtcMidnight,
} = require('../utils/dateUtils');

/**
 * Validates POST /api/v1/appointments request body before any database call.
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required',
    });
  }

  const normalizedDate = parseUtcMidnight(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid appointment date is required (YYYY-MM-DD)',
    });
  }

  if (normalizedDate < getTodayUtcMidnight()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  if (!ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`,
    });
  }

  req.validatedBooking = {
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType,
  };

  return next();
}

module.exports = validateAppointment;
