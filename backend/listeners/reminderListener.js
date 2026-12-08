const appointmentEvents = require('../events/appointmentEvents');

/**
 * Simulates an asynchronous 2-second SMS reminder when an appointment is booked.
 * Errors are caught and logged so background failures never crash the server.
 */
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const dateLabel =
      date instanceof Date ? date.toISOString().slice(0, 10) : String(date);

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Sending SMS for ${appointmentNo} (${doctorName}, ${dateLabel} ${timeSlot})`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error(`[REMINDER] error | ${new Date().toISOString()} |`, err.message);
  }
});

// Prevent unhandled 'error' events from crashing Node.js
appointmentEvents.on('error', (err) => {
  console.error(`[EVENT ERROR] ${new Date().toISOString()} |`, err.message);
});
