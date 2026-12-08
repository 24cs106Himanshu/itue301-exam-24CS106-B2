const EventEmitter = require('events');

/**
 * Custom EventEmitter for MediSlot asynchronous domain events.
 */
class AppointmentEvents extends EventEmitter {}

module.exports = new AppointmentEvents();
