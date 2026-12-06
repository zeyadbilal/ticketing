import { natsWrapper } from './nats-wrapper';
import { OrderCreatedListener } from './events/listeners/order-created-listener';
import { getExpirationQueue } from './queues/expiration-queue';

const start = async () => {
  const requiredVariables = [
    'NATS_CLIENT_ID',
    'NATS_URL',
    'NATS_CLUSTER_ID',
    'REDIS_HOST',
  ];
  const missingVariable = requiredVariables.find((name) => !process.env[name]);
  if (missingVariable) {
    throw new Error(`${missingVariable} must be defined`);
  }

  try {
    await natsWrapper.connect(
      process.env.NATS_CLUSTER_ID!,
      process.env.NATS_CLIENT_ID!,
      process.env.NATS_URL!,
    );
    natsWrapper.client.on('close', () => {
      console.log('NATS connection closed');
      process.exit();
    });
    process.on('SIGINT', () => natsWrapper.client.close());
    process.on('SIGTERM', () => natsWrapper.client.close());

    getExpirationQueue();
    new OrderCreatedListener(natsWrapper.client).listen();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

void start();
