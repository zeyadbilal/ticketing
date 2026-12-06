import { Message, Stan } from 'node-nats-streaming';
import { OrderCreatedEvent, OrderStatus } from '@zbgtickets/common';
import { Ticket } from '../../../models/ticket';
import { natsWrapper } from '../../../nats-wrapper';
import { OrderCreatedListener } from '../order-created-listener';

it('marks a ticket reserved and publishes its updated version', async () => {
  const ticket = Ticket.build({
    title: 'concert',
    price: 20,
    userId: 'seller-123',
  });
  await ticket.save();
  const listener = new OrderCreatedListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;
  const data: OrderCreatedEvent['data'] = {
    id: 'order-123',
    version: 0,
    status: OrderStatus.Created,
    userId: 'buyer-123',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    ticket: { id: ticket.id, price: ticket.price },
  };

  await listener.onMessage(data, msg);

  const updatedTicket = await Ticket.findById(ticket.id);
  expect(updatedTicket?.orderId).toBe('order-123');
  expect(updatedTicket?.version).toBe(1);
  expect(natsWrapper.client.publish).toHaveBeenCalledTimes(1);
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
