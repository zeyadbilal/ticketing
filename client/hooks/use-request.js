import axios from 'axios';
import { useState } from 'react';

export default ({ url, method, body, onSuccess }) => {
  const [errors, setErrors] = useState(null);

  const doRequest = async (props = {}) => {
    try {
      setErrors(null);
      const requestBody = { ...(body || {}), ...props };
      const response = await axios[method](url, requestBody);

      if (onSuccess) {
        onSuccess(response.data);
      }

      return response.data;
    } catch (err) {
      const requestErrors = err.response?.data?.errors || [
        { message: 'Something went wrong. Please try again.' },
      ];
      setErrors(
        <div className="alert alert-danger">
          <h4>Ooops....</h4>
          <ul className="my-0">
            {requestErrors.map((err, index) => (
              <li key={`${err.message}-${index}`}>{err.message}</li>
            ))}
          </ul>
        </div>,
      );
    }
  };

  return { doRequest, errors };
};
