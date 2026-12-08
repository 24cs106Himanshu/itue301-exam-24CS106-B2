const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Generates a unique appointment number (e.g., MS1733645123456).
 */
function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/appointments
 * Patient only: validates payload, checks availability and slot clash,
 * computes fee on the server, saves appointment, returns 201 immediately,
 * and emits 'appointment-booked' for async SMS reminder.
 */
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType } = req.validatedBooking;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable',
        });
      }

      const existingBooking = await Appointment.findOne({
        doctorId,
        date,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existingBooking) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor',
        });
      }

      // Compute fee strictly on the server (ignore any fee sent by client)
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const created = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: req.user.id,
        doctorId,
        date,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      const appointment = await Appointment.findById(created._id).populate(
        'doctorId',
        'name specialization'
      );

      // Respond immediately before emitting the async background reminder event
      res.status(201).json({
        success: true,
        appointment,
      });

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/appointments/my
 * Patient only: returns logged-in patient's appointments sorted newest-first.
 */
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/appointments
 * Doctor only: lists appointments for the Doctor Panel.
 */
router.get('/', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: 1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner only: cancels a 'booked' appointment (403 if another user owns it).
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: ${appointment.status})`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor only: advances appointment forward one step:
 * booked -> checked-in -> in-consultation -> completed.
 */
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findById(req.params.id);
      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found',
        });
      }

      const expectedNext = NEXT_STATUS[appointment.status];
      if (!expectedNext) {
        return res.status(400).json({
          success: false,
          message: `Cannot advance appointment from '${appointment.status}' status`,
        });
      }

      if (req.body?.status && req.body.status !== expectedNext) {
        return res.status(400).json({
          success: false,
          message: `Invalid transition: '${appointment.status}' can only move to '${expectedNext}'`,
        });
      }

      appointment.status = expectedNext;
      await appointment.save();
      await appointment.populate('doctorId', 'name specialization');
      await appointment.populate('patientId', 'name phone');

      return res.status(200).json({
        success: true,
        appointment,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
