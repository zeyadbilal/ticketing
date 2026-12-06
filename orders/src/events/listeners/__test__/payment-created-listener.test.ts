import { Message, Stan } from 'node-nats-streaming';
import { Order, OrderStatus } from '../../../models/order';
import { Ticket } from '../../../models/ticket';
import { PaymentCreatedListener } from '../payment-created-listener';

it('marks a paid order complete', async () => {
  const ticket = Ticket.build({ title: 'concert', price: 20 });
  await ticket.save();
  const order = Order.build({
    userId: 'buyer-123',
    status: OrderStatus.AwaitingPayment,
    expiresAt: new Date(Date.now() + 60_000),
    ticket,
  });
  await order.save();
  const listener = new PaymentCreatedListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;

  await listener.onMessage(
    { id: 'payment-123', orderId: order.id, stripeId: 'charge-123' },
    msg,
  );

  expect((await Order.findById(order.id))?.status).toBe(OrderStatus.Complete);
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
