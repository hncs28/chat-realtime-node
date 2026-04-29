import express from 'express';
import {
  getUsers,
  createUser,
  loginUser,
  updateUserByEmail,
  deleteUserByEmail,
  getAllUsers,
  searchUsersByNameOrEmail,
} from './user.controller.js';

const router = express.Router();

router.get('/', getUsers);
router.get('/search', searchUsersByNameOrEmail);
router.post('/create', createUser);
router.post('/login', loginUser);
router.patch('/:email', updateUserByEmail);
router.delete('/:email', deleteUserByEmail);
router.get('/all', getAllUsers);
export default router;