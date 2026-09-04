const Joi = require('joi');

const createOrder = Joi.object({
  items: Joi.array().items(
    Joi.object({
      service: Joi.string().required(),
      options: Joi.object().default({}),
      quantity: Joi.number().integer().min(1).default(1),
      width: Joi.number().min(0).allow(null).optional(),
      length: Joi.number().min(0).allow(null).optional(),
      notes: Joi.string().max(500).allow('', null).optional(),
    })
  ).min(1).required(),

  address: Joi.string().required(),
  scheduledDate: Joi.date().min('now').required(),
  scheduledTime: Joi.string().allow('', null).optional(), // HH:MM or flexible format
  isSameDay: Joi.boolean().default(false),

  paymentMethod: Joi.string().valid('cash', 'card', 'apple_pay', 'google_pay', 'wallet', 'instapay').default('cash'),
  couponCode: Joi.string().uppercase().allow(null, '').optional(),
  customerNotes: Joi.string().max(1000).allow('', null).optional(),
  instapayReceipt: Joi.string().allow(null, '').optional(),
});

const updateStatus = Joi.object({
  status: Joi.string().valid('confirmed', 'assigned', 'on_the_way', 'started', 'completed', 'cancelled').required(),
  employeeId: Joi.string().when('status', { is: 'assigned', then: Joi.required() }),
  note: Joi.string().max(500).optional(),
  cancelReason: Joi.string().when('status', { is: 'cancelled', then: Joi.required() }),
});

const completeOrder = Joi.object({
  employeeNotes: Joi.string().max(2000).optional(),
  completionOtp: Joi.string().length(6).required(),
  customerSignature: Joi.string().optional(),
});

const validateCoupon = Joi.object({
  code: Joi.string().required(),
  orderAmount: Joi.number().min(0).required(),
  serviceIds: Joi.array().items(Joi.string()).optional(),
});

const addReview = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  qualityRating: Joi.number().integer().min(1).max(5).optional(),
  punctualityRating: Joi.number().integer().min(1).max(5).optional(),
  professionalismRating: Joi.number().integer().min(1).max(5).optional(),
  comment: Joi.string().max(1000).optional(),
});

module.exports = { createOrder, updateStatus, completeOrder, validateCoupon, addReview };
