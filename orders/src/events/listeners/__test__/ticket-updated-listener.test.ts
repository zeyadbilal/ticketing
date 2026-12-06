import { Message, Stan } from 'node-nats-streaming';
import { Ticket } from '../../../models/ticket';
import { TicketUpdatedListener } from '../ticket-updated-listener';

it('applies the next ticket version', async () => {
  const ticket = Ticket.build({
    id: '507f1f77bcf86cd799439011',
    title: 'old title',
    price: 20,
  });
  await ticket.save();
  const listener = new TicketUpdatedListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;

  await listener.onMessage(
    {
      id: ticket.id,
      version: 1,
      title: 'updated title',
      price: 25,
      userId: 'seller-123',
    },
    msg,
  );

  const updated = await Ticket.findById(ticket.id);
  expect(updated?.title).toBe('updated title');
  expect(updated?.price).toBe(25);
  expect(updated?.version).toBe(1);
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
