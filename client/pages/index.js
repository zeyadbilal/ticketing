import Link from 'next/link';

const LandingPage = ({ currentUser, tickets }) => {
  return (
    <div>
      <h1>Tickets</h1>
      <p>{currentUser ? 'You are signed in' : 'You are NOT signed in'}</p>
      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Price</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>{ticket.title}</td>
              <td>${Number(ticket.price).toFixed(2)}</td>
              <td>
                <Link href={`/tickets/${ticket.id}`}>View</Link>
              </td>
            </tr>
          ))}
          {!tickets.length && (
            <tr>
              <td colSpan="3">No tickets are available yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

LandingPage.getInitialProps = async (_context, client) => {
  const { data } = await client.get('/api/tickets');

  return { tickets: data };
};

export default LandingPage;
