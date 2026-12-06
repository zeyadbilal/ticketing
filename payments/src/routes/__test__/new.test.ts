import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../../app';
import { Order } from '../../models/order';
import { OrderStatus } from '@zbgtickets/common';
import { natsWrapper } from '../../nats-wrapper';

const signinAs = (id: string) => {
  const token = jwt.sign({ id, email: 'test@test.com' }, process.env.JWT_KEY!);
  const base64 = Buffer.from(JSON.stringify({ jwt: token })).toString('base64');
  return [`session=${base64}`];
};

const buildOrder = async (userId: string, status = OrderStatus.Created) => {
  const order = Order.build({
    id: new mongoose.Types.ObjectId().toHexString(),
    version: 0,
    userId,
    price: 20,
    status,
    expiresAt: new Date(Date.now() + 60_000),
  });
  await order.save();
  return order;
};

it('charges an owned, active order and publishes a payment event', async () => {
  const userId = new mongoose.Types.ObjectId().toHexString();
  const order = await buildOrder(userId);

  await request(app)
    .post('/api/payments')
    .set('Cookie', signinAs(userId))
    .send({ token: 'test-token', orderId: order.id })
    .expect(201);

  expect(natsWrapper.client.publish).toHaveBeenCalledTimes(1);
});

it('rejects payment for another user’s order', async () => {
  const order = await buildOrder(new mongoose.Types.ObjectId().toHexString());

  await request(app)
    .post('/api/payments')
    .set('Cookie', global.signin())
    .send({ token: 'test-token', orderId: order.id })
    .expect(401);
});

it('rejects payment for a cancelled order', async () => {
  const userId = new mongoose.Types.ObjectId().toHexString();
  const order = await buildOrder(userId, OrderStatus.Cancelled);

  await request(app)
    .post('/api/payments')
    .set('Cookie', signinAs(userId))
    .send({ token: 'test-token', orderId: order.id })
    .expect(400);
});
