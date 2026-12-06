import { useEffect, useState } from 'react';
import StripeCheckout from 'react-stripe-checkout';
import Router from 'next/router';
import useRequest from '../../hooks/use-request';

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

const OrderShow = ({ order, currentUser }) => {
  const [timeLeft, setTimeLeft] = useState(null);
  const { doRequest, errors } = useRequest({
    url: '/api/payments',
    method: 'post',
    body: { orderId: order.id },
    onSuccess: () => Router.push('/orders'),
  });

  useEffect(() => {
    const updateTimeLeft = () => {
      setTimeLeft(
        Math.max(
          0,
          Math.ceil((new Date(order.expiresAt).getTime() - Date.now()) / 1000),
        ),
      );
    };

    updateTimeLeft();
    const timerId = setInterval(updateTimeLeft, 1000);
    return () => clearInterval(timerId);
  }, [order.expiresAt]);

  if (order.status === 'complete') {
    return <p>This order has been paid.</p>;
  }
  if (order.status === 'cancelled' || (timeLeft !== null && timeLeft === 0)) {
    return <p>Order expired or cancelled.</p>;
  }

  return (
    <div>
      <h1>{order.ticket.title}</h1>
      <p>Time left to pay: {timeLeft} seconds</p>
      <p>Total: ${Number(order.ticket.price).toFixed(2)}</p>
      {errors}
      {stripeKey ? (
        <StripeCheckout
          token={({ id }) => doRequest({ token: id })}
          stripeKey={stripeKey}
          amount={Math.round(Number(order.ticket.price) * 100)}
          email={currentUser?.email}
        />
      ) : (
        <p>
          Checkout is unavailable until a Stripe publishable key is configured.
        </p>
      )}
    </div>
  );
};

OrderShow.getInitialProps = async (context, client) => {
  const { data } = await client.get(`/api/orders/${context.query.orderId}`);
  return { order: data };
};

export default OrderShow;
