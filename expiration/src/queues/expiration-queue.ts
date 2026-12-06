import Queue from 'bull';
import { ExpirationCompletePublisher } from '../events/publishers/expiration-complete-publisher';
import { natsWrapper } from '../nats-wrapper';

interface Payload {
  orderId: string;
}

let expirationQueue: ReturnType<typeof Queue> | undefined;

export const getExpirationQueue = () => {
  if (expirationQueue) {
    return expirationQueue;
  }

  const redisHost = process.env.REDIS_HOST;
  if (!redisHost) {
    throw new Error('REDIS_HOST must be defined');
  }

  expirationQueue = new Queue<Payload>('order:expiration', {
    redis: { host: redisHost },
  });
  expirationQueue.process(async (job) => {
    const payload = job.data as Payload;
    await new ExpirationCompletePublisher(natsWrapper.client).publish({
      orderId: payload.orderId,
    });
  });

  return expirationQueue;
};
