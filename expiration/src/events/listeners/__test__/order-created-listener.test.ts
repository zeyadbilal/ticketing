import { Message, Stan } from 'node-nats-streaming';
import { OrderCreatedEvent, OrderStatus } from '@zbgtickets/common';
import { OrderCreatedListener } from '../order-created-listener';

const mockAdd = jest.fn().mockResolvedValue(undefined);
jest.mock('../../../queues/expiration-queue', () => ({
  getExpirationQueue: () => ({ add: mockAdd }),
}));

it('schedules expiration and acknowledges the event', async () => {
  const listener = new OrderCreatedListener({} as Stan);
  const msg = { ack: jest.fn() } as unknown as Message;
  const expiresAt = new Date(Date.now() + 30_000).toISOString();
  const data: OrderCreatedEvent['data'] = {
    id: 'order-123',
    version: 0,
    status: OrderStatus.Created,
    userId: 'user-123',
    expiresAt,
    ticket: { id: 'ticket-123', price: 25 },
  };

  await listener.onMessage(data, msg);

  expect(mockAdd).toHaveBeenCalledWith(
    { orderId: 'order-123' },
    expect.objectContaining({ delay: expect.any(Number), attempts: 5 }),
  );
  expect(msg.ack).toHaveBeenCalledTimes(1);
});
