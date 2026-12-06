import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import { User } from '../models/user';
import { validateRequest, BadRequestError } from '@zbgtickets/common';
const router = express.Router();

router.post(
  '/api/users/signup',
  [
    body('email').isEmail().withMessage('Email must be valid'),
    body('password')
      .trim()
      .isLength({ min: 4, max: 20 })
      .withMessage('Password must be between 4 and 20 characters'),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log('Email already in use');
      throw new BadRequestError('Email in use');
    }

    const user = User.build({ email, password });
    console.log('User created successfully');
    await user.save();

    // Generate JWT
    const userJwt = jwt.sign(
      {
        id: user._id,
        email: user.email,
      },
      process.env.JWT_KEY!,
    );
    console.log('JWT generated successfully');
    req.session = { jwt: userJwt }; //هنا بقى بنربط الـ JWT بالـ Cookie Session.
    console.log('JWT stored in session successfully');
    res.status(201).send(user);
  },
);

export { router as signupRouter };
