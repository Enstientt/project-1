import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import coachRoutes from './routes/coach';
import mealsRoutes from './routes/meals';
import productsRoutes from './routes/products';
import profileRoutes from './routes/profile';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/profile', profileRoutes);
app.use('/api/meals', mealsRoutes);
app.use('/api/coach', coachRoutes);
app.use('/api/products', productsRoutes);

app.listen(port, () => {
  console.log(`Diet Coach API running on http://localhost:${port}`);
});
