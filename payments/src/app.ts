import express from 'express';
import cookieSession from 'cookie-session';
import { currentUser, errorHandler, NotFoundError } from '@zbgtickets/common';
import { createChargeRouter } from './routes/new';

const app = express();
app.set('trust proxy', true);
app.use(express.json());
app.use(
  cookieSession({
    signed: false,
    secure: process.env.COOKIE_SECURE === 'true',
  }),
);
app.use(currentUser);
app.use(createChargeRouter);
app.use((req, res) => {
  throw new NotFoundError();
});
app.use(errorHandler);

export { app };
