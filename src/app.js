import express from 'express';
import cors from 'cors';
import userRoutes from './modules/user/user.route.js';
import conversationRoutes from './modules/conversation/conversation.route.js';
import messageRoutes from './modules/message/message.route.js';

const app = express();

app.use(
  cors({
    origin: 'http://localhost:5173',
  })
);

app.use(express.json());

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);


export default app;