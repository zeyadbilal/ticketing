import { Message, Stan } from 'node-nats-streaming';
import { Ticket } from '../../../models/ticket';
import { natsWrapper } from '../../../nats-wrapper';
import { OrderCancelledListener } from '../order-cancelled-listener';

it('releases the ticket only for the matching order and publishes the update', async () => {
  const ticket = Ticket.build({
    title: 'concert',
    price: 20,
    userId: 'seller-123',
  });
  ticket.set({ orderId: 'order-123' });
  await ticket.save();
  const listener = new OrderCancelledListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;

  await listener.onMessage(
    { id: 'order-123', version: 1, ticket: { id: ticket.id } },
    msg,
  );

  const updatedTicket = await Ticket.findById(ticket.id);
  expect(updatedTicket?.orderId).toBeUndefined();
  expect(updatedTicket?.version).toBe(1);
  expect(natsWrapper.client.publish).toHaveBeenCalledTimes(1);
  expect(msg.ack).toHaveBeenCalledTimes(1);
});

it('ignores a stale cancellation for a different reservation', async () => {
  const ticket = Ticket.build({
    title: 'concert',
    price: 20,
    userId: 'seller-123',
  });
  ticket.set({ orderId: 'newer-order' });
  await ticket.save();
  const listener = new OrderCancelledListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;

  await listener.onMessage(
    { id: 'old-order', version: 1, ticket: { id: ticket.id } },
    msg,
  );

  expect((await Ticket.findById(ticket.id))?.orderId).toBe('newer-order');
  expect(natsWrapper.client.publish).not.toHaveBeenCalled();
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
