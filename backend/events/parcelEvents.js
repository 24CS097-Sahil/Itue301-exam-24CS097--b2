const EventEmitter = require('events');

/**
 * Custom EventEmitter for parcel lifecycle domain events.
 */
class ParcelEventEmitter extends EventEmitter {}

module.exports = new ParcelEventEmitter();
