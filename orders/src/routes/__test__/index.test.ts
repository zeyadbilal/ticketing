import request from 'supertest';
import { app } from '../../app';
import { Ticket } from '../../models/ticket';

const buildTicket = async () => {
  const ticket = Ticket.build({ title: 'concert', price: 20 });
  await ticket.save();
  return ticket;
};

it('returns only the signed-in user’s orders, with ticket details', async () => {
  const ticketOne = await buildTicket();
  const ticketTwo = await buildTicket();
  const ticketThree = await buildTicket();
  const firstUser = global.signin();
  const secondUser = global.signin();

  await request(app)
    .post('/api/orders')
    .set('Cookie', firstUser)
    .send({ ticketId: ticketOne.id })
    .expect(201);

  const { body: orderOne } = await request(app)
    .post('/api/orders')
    .set('Cookie', secondUser)
    .send({ ticketId: ticketTwo.id })
    .expect(201);
  const { body: orderTwo } = await request(app)
    .post('/api/orders')
    .set('Cookie', secondUser)
    .send({ ticketId: ticketThree.id })
    .expect(201);

  const response = await request(app)
    .get('/api/orders')
    .set('Cookie', secondUser)
    .expect(200);

  expect(response.body).toHaveLength(2);
  expect(response.body.map((order: { id: string }) => order.id)).toEqual([
    orderOne.id,
    orderTwo.id,
  ]);
  expect(response.body[0].ticket.id).toEqual(ticketTwo.id);
  expect(response.body[1].ticket.id).toEqual(ticketThree.id);
});
