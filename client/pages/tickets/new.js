import { useState } from 'react';
import Router from 'next/router';
import useRequest from '../../hooks/use-request';

const NewTicket = () => {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const { doRequest, errors } = useRequest({
    url: '/api/tickets',
    method: 'post',
    body: { title, price },
    onSuccess: () => Router.push('/'),
  });

  const onSubmit = (event) => {
    event.preventDefault();
    doRequest();
  };

  const onBlur = () => {
    const value = Number.parseFloat(price);
    if (!Number.isNaN(value)) {
      setPrice(value.toFixed(2));
    }
  };

  return (
    <div>
      <h1>Create a Ticket</h1>
      <form onSubmit={onSubmit}>
        <div className="mb-3">
          <label htmlFor="ticket-title" className="form-label">
            Title
          </label>
          <input
            id="ticket-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="form-control"
            required
          />
        </div>
        <div className="mb-3">
          <label htmlFor="ticket-price" className="form-label">
            Price
          </label>
          <input
            id="ticket-price"
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onBlur={onBlur}
            onChange={(event) => setPrice(event.target.value)}
            className="form-control"
            required
          />
        </div>
        {errors}
        <button className="btn btn-primary" type="submit">
          Submit
        </button>
      </form>
    </div>
  );
};

export default NewTicket;
