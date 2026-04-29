import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from './user.model.js';

const SALT_ROUNDS = 10;

export const getUsersService = async () => {
  return await User.find().select('-email');
};

export const createUserService = async ({ name, email, password }) => {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hashedPassword });
  return user;
};

export const loginUserService = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) return null;

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return null;

  const payload = { id: user._id, email: user.email };
  const secret = process.env.JWT_SECRET || 'dev_jwt_secret';
  const token = jwt.sign(payload, secret, { expiresIn: '1h' });

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  };
};

export const updateUserByEmailService = async (email, updates) => {
  const payload = { ...updates };

  if (payload.password) {
    payload.password = await bcrypt.hash(payload.password, SALT_ROUNDS);
  }

  return await User.findOneAndUpdate({ email }, payload, {
    new: true,
    runValidators: true,
  });
};

export const deleteUserByEmailService = async (email) => {
  return await User.findOneAndDelete({ email });
};

export const getAllUsersService = async () => {
  return await User.find().select('name email');
};

export const searchUsersByNameOrEmailService = async (query, { limit = 20 } = {}) => {
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escapedQuery, 'i');

  return await User.find({
    $or: [{ name: regex }, { email: regex }],
  })
    .select('name email')
    .limit(limit);
};