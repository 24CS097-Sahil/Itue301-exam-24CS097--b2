const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * Number(weightKg);
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

function generateTrackingId() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
}

function findParcelByIdOrTracking(id) {
  if (typeof id === 'string' && id.startsWith('SP')) {
    return Parcel.findOne({ trackingId: id });
  }
  return Parcel.findById(id);
}

// POST /api/v1/parcels (Customer) - book a parcel
router.post(
  '/',
  authGuard,
  authorize('customer'),
  validateParcel,
  async (req, res, next) => {
    try {
      const { originHubId, destinationCity, weightKg, serviceType } = req.body;

      const hub = await Hub.findById(originHubId);
      if (!hub || !hub.isOperational) {
        return res.status(400).json({
          success: false,
          message: !hub
            ? 'Origin hub does not exist'
            : 'Origin hub is not operational',
        });
      }

      const resolvedService = serviceType || 'standard';
      const charge = calculateCharge(weightKg, resolvedService);
      const trackingId = generateTrackingId();

      const parcel = await Parcel.create({
        trackingId,
        customerId: req.user.id,
        originHubId: hub._id,
        destinationCity: destinationCity.trim(),
        weightKg,
        serviceType: resolvedService,
        charge,
        status: 'booked',
      });

      await parcel.populate('originHubId', 'name city');

      const customer = await Customer.findById(req.user.id).select('email').lean();
      parcelEvents.emit('parcel-booked', {
        trackingId: parcel.trackingId,
        destinationCity: parcel.destinationCity,
        email: customer ? customer.email : 'unknown',
      });

      return res.status(201).json({
        success: true,
        parcel,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/parcels/my (Customer) - list logged-in customer's parcels
router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel (Owner only)
router.patch(
  '/:id/cancel',
  authGuard,
  authorize('customer'),
  async (req, res, next) => {
    try {
      const parcel = await findParcelByIdOrTracking(req.params.id);
      if (!parcel) {
        return res.status(404).json({
          success: false,
          message: 'Parcel not found',
        });
      }

      if (parcel.customerId.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only cancel your own parcels',
        });
      }

      if (parcel.status !== 'booked') {
        return res.status(400).json({
          success: false,
          message: 'Parcel can only be cancelled while status is booked',
        });
      }

      parcel.status = 'cancelled';
      await parcel.save();
      await parcel.populate('originHubId', 'name city');

      return res.status(200).json({
        success: true,
        parcel,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/v1/parcels/:id/status (Agent only) - move forward only
router.patch(
  '/:id/status',
  authGuard,
  authorize('agent'),
  async (req, res, next) => {
    try {
      const parcel = await findParcelByIdOrTracking(req.params.id);
      if (!parcel) {
        return res.status(404).json({
          success: false,
          message: 'Parcel not found',
        });
      }

      const currentIndex = STATUS_FLOW.indexOf(parcel.status);
      if (currentIndex === -1 || currentIndex >= STATUS_FLOW.length - 1) {
        return res.status(400).json({
          success: false,
          message: `Cannot advance parcel from status '${parcel.status}'`,
        });
      }

      const expectedNext = STATUS_FLOW[currentIndex + 1];
      const requestedStatus = req.body && req.body.status;

      if (requestedStatus !== undefined && requestedStatus !== expectedNext) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${parcel.status}' to '${requestedStatus}'. Next allowed status is '${expectedNext}'`,
        });
      }

      parcel.status = expectedNext;
      await parcel.save();
      await parcel.populate('originHubId', 'name city');

      return res.status(200).json({
        success: true,
        parcel,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
