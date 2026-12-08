const parcelEvents = require('../events/parcelEvents');

/**
 * Listener for parcel-booked events.
 * Simulates a 2-second asynchronous SMS notification without blocking the HTTP response.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] trackingId=${trackingId} destination=${destinationCity} email=${email}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[NOTIFY] done  [${new Date().toISOString()}] SMS/email dispatched for ${trackingId} to ${email}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error [${new Date().toISOString()}] Failed to send notification for ${trackingId}:`,
      err.message
    );
  }
});
