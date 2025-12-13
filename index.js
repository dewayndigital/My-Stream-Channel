require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const http     = require('http');
const socketIo = require('socket.io');
const cors     = require('cors');
const multer   = require('multer');
const path     = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

/* ---------- Mongo ---------- */
console.log('Connecting to Mongo...');
mongoose.connect(process.env.MONGO)
  .then(() => console.log('Mongo connected'))
  .catch(err => console.error('Mongo fail', err));

const Video = mongoose.model('Video', new mongoose.Schema({
  title: String, author: String, views: { type: Number, default: 0 },
  age: String, thumb: String, avatar: String, createdAt: { type: Date, default: Date.now }
}));

/* ---------- Middleware ---------- */
app.use(cors());
app.use(express.json());

/* ---------- REQUEST LOGGER ---------- */
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}  content-length:${req.headers['content-length'] || 0}`);
  next();
});

/* ---------- Static ---------- */
app.use('/uploads', express.static('uploads'));
app.use(express.static('.'));
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'StreamChannel.html')));

/* ---------- Multer ---------- */
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 100 * 1024 * 1024 } // 100 MB
});

/* ---------- Routes ---------- */
app.get('/videos', async (_, res) => {
  const list = await Video.find().sort({ createdAt: -1 });
  console.log('Sent videos', list.length);
  res.json(list);
});

app.post('/videos', upload.single('video'), async (req, res) => {
  console.log('POST /videos body keys:', Object.keys(req.body));
  console.log('File info:', req.file);
  if (!req.file) {
    console.log('No file received');
    return res.status(400).json({ error: 'No file' });
  }
  const { title, author } = req.body;
  const thumb = req.file.filename;
  const v = await Video.create({ title, author, thumb, avatar: `https://i.pravatar.cc/40?u=${author}`, age: 'Just now' });
  console.log('Inserted video', v._id);
  io.emit('video:new', v);
  res.json(v);
});

app.patch('/videos/:id/views', async (req, res) => {
  const v = await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
  io.emit('video:view', { id: v._id, views: v.views });
  res.sendStatus(204);
});

/* ---------- Socket ---------- */
io.on('connection', s => console.log('Socket client', s.id));

/* ---------- Start ---------- */
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`API + logs on ${PORT}`));
