// File: backend/src/controllers/payment.webhook.controller.js

import { verifyRazorpaySignature } from '../providers/razorpay.provider.js';
import { verifyDodoSignature } from '../providers/dodo.provider.js';
import { allocateCreditsAndFulfill } from '../services/paymentCredit.service.js';

// RAZORPAY WEBHOOK (POST /api/payment/webhook/razorpay)
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body; // Buffer from express.raw

    const isValid = verifyRazorpaySignature(rawBody, signature);
    if (!isValid) {
      console.error('❌ Invalid Razorpay Webhook Signature!');
      return res.status(400).send('Invalid signature');
    }

    const event = JSON.parse(rawBody.toString());

    // Fulfill when order or payment is captured
    if (event.event === 'order.paid' || event.event === 'payment.captured') {
      const orderId = event.payload.payment.entity.order_id;
      const paymentId = event.payload.payment.entity.id;

      await allocateCreditsAndFulfill({
        orderId,
        paymentId,
        provider: 'razorpay',
        signature,
      });
    }

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('Webhook Error:', err);
    return res.status(500).send('Internal Server Error');
  }
};

// DODO PAYMENTS WEBHOOK (POST /api/payment/webhook/dodo)
export const handleDodoWebhook = async (req, res) => {
  try {
    const signature = req.headers['webhook-signature'] || req.headers['x-dodo-signature'];
    const rawBody = req.body;

    const isValid = verifyDodoSignature(rawBody, signature);
    if (!isValid) {
      return res.status(400).send('Invalid signature');
    }

    const event = JSON.parse(rawBody.toString());

    if (event.type === 'payment.succeeded' || event.type === 'checkout.completed') {
      const orderId = event.data?.session_id || event.data?.order_id;
      const paymentId = event.data?.payment_id;

      await allocateCreditsAndFulfill({
        orderId,
        paymentId,
        provider: 'dodo',
      });
    }

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    return res.status(500).send('Internal Server Error');
  }
};