import express, { Request, Response } from 'express';
import { body } from 'express-validator';
import {
  BadRequestError,
  NotAuthorizedError,
  NotFoundError,
  OrderStatus,
  requireAuth,
  validateRequest,
} from '@zbgtickets/common';
import { getStripe } from '../stripe';
import { Order } from '../models/order';
import { Payment } from '../models/payment';
import { PaymentCreatedPublisher } from '../events/publishers/payment-created-publisher';
import { natsWrapper } from '../nats-wrapper';

const router = express.Router();

router.post(
  '/api/payments',
  requireAuth,
  [
    body('token').notEmpty().withMessage('Payment token is required'),
    body('orderId').notEmpty().withMessage('Order ID is required'),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const { token, orderId } = req.body as { token: string; orderId: string };
    const order = await Order.findById(orderId);
    if (!order) {
      throw new NotFoundError();
    }
    if (order.userId !== req.currentUser!.id) {
      throw new NotAuthorizedError();
    }
    if (
      order.status === OrderStatus.Cancelled ||
      order.status === OrderStatus.Complete ||
      order.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestError('This order is no longer eligible for payment');
    }

    const existingPayment = await Payment.findOne({ orderId });
    if (existingPayment) {
      await new PaymentCreatedPublisher(natsWrapper.client).publish({
        id: existingPayment.id,
        orderId: existingPayment.orderId,
        stripeId: existingPayment.stripeId,
      });
      return res.status(200).send({ id: existingPayment.id });
    }

    const charge = await getStripe().charges.create(
      {
        currency: 'usd',
        amount: Math.round(order.price * 100),
        source: token,
      },
      { idempotencyKey: `ticket-order-${orderId}` },
    );
    const payment = Payment.build({ orderId, stripeId: charge.id });
    await payment.save();

    await new PaymentCreatedPublisher(natsWrapper.client).publish({
      id: payment.id,
      orderId: payment.orderId,
      stripeId: payment.stripeId,
    });

    res.status(201).send({ id: payment.id });
  },
);

export { router as createChargeRouter };
