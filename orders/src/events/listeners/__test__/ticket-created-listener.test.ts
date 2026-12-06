import { Message, Stan } from 'node-nats-streaming';
import { TicketCreatedEvent } from '@zbgtickets/common';
import { Ticket } from '../../../models/ticket';
import { TicketCreatedListener } from '../ticket-created-listener';

it('creates a local ticket copy using the source ID and acknowledges', async () => {
  const listener = new TicketCreatedListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;

  await listener.onMessage(
    {
      id: '507f1f77bcf86cd799439011',
      version: 0,
      title: 'concert',
      price: 20,
      userId: 'seller-123',
    } as TicketCreatedEvent['data'],
    msg,
  );

  const ticket = await Ticket.findById('507f1f77bcf86cd799439011');
  expect(ticket?.title).toBe('concert');
  expect(ticket?.version).toBe(0);
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
