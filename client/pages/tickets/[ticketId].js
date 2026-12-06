import Router from 'next/router';
import useRequest from '../../hooks/use-request';

const TicketShow = ({ ticket, currentUser }) => {
  const { doRequest, errors } = useRequest({
    url: '/api/orders',
    method: 'post',
    body: { ticketId: ticket.id },
    onSuccess: (order) => Router.push(`/orders/${order.id}`),
  });

  return (
    <div>
      <h1>{ticket.title}</h1>
      <h4>Price: ${Number(ticket.price).toFixed(2)}</h4>
      {errors}
      {currentUser ? (
        <button onClick={() => doRequest()} className="btn btn-primary">
          Purchase
        </button>
      ) : (
        <p>Sign in to reserve this ticket.</p>
      )}
    </div>
  );
};

TicketShow.getInitialProps = async (context, client) => {
  const { data } = await client.get(`/api/tickets/${context.query.ticketId}`);
  return { ticket: data };
};

export default TicketShow;
