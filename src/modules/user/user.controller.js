import {
    getUsersService,
    createUserService,
    loginUserService,
    updateUserByEmailService,
    deleteUserByEmailService,
    getAllUsersService,
    searchUsersByNameOrEmailService,
} from './user.service.js';

export const getUsers = async (req, res) => {
    try {
        const users = await getUsersService();
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createUser = async (req, res) => {
    try {
        const { name, email, password } = req.body ?? {};
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'name, email, and password are required' });
        }

        const user = await createUserService({ name, email, password });
        res.status(201).json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};
        if (!email || !password) {
            return res.status(400).json({ message: 'email and password are required' });
        }

        const result = await loginUserService({ email, password });
        if (!result) {
            return res.status(401).json({ message: 'invalid email or password' });
        }

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateUserByEmail = async (req, res) => {
    try {
        const { email } = req.params;
        const { name, password } = req.body ?? {};

        if (!name && !password) {
            return res.status(400).json({ message: 'name or password is required' });
        }

        const user = await updateUserByEmailService(email, { name, password });
        if (!user) {
            return res.status(404).json({ message: 'user not found' });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const deleteUserByEmail = async (req, res) => {
    try {
        const { email } = req.params;
        const user = await deleteUserByEmailService(email);

        if (!user) {
            return res.status(404).json({ message: 'user not found' });
        }

        res.json({ message: 'user deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        const users = await getAllUsersService();
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const searchUsersByNameOrEmail = async (req, res) => {
    try {
        const query = `${req.query.q ?? ''}`.trim();
        const limit = Number.parseInt(req.query.limit ?? '20', 10);

        if (!query) {
            return res.status(400).json({ message: 'q is required' });
        }

        if (Number.isNaN(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ message: 'limit must be between 1 and 100' });
        }

        const users = await searchUsersByNameOrEmailService(query, { limit });
        return res.json(users);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};