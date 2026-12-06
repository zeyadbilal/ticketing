import Link from 'next/link';

const OrderIndex = ({ orders }) => (
  <div>
    <h1>My Orders</h1>
    {orders.length ? (
      <table className="table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Status</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.ticket.title}</td>
              <td>{order.status}</td>
              <td>
                <Link href={`/orders/${order.id}`}>View</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <p>You do not have any orders yet.</p>
    )}
  </div>
);

OrderIndex.getInitialProps = async (_context, client) => {
  const { data } = await client.get('/api/orders');
  return { orders: data };
};

export default OrderIndex;
