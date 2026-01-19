const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const chatRoutes = require('./src/routes/chatRoutes');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/ai', chatRoutes);

app.get('/', (req, res) => res.send('MS-Health-AI-Service: Online'));

app.listen(PORT, () => {
  console.log(`Servidor de IA ejecutándose en el puerto ${PORT}`);
});