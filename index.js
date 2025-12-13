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

/* ------ Mongo ------ */
mongoose.connect(process.env.MONGO || 'mongodb://localhost:27017/stream');
const Video = mongoose.model('Video', new mongoose.Schema({
  title: String, author: String, views: { type: Number, default: 0 },
  age: String, thumb: String, avatar: String, createdAt: { type: Date, default: Date.now }
}));

/* ------ Middleware ------ */
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use(express.static('.')); // serve the HTML file from same folder

/* ------ Routes ------ */
app.get('/videos', async (_, res) => res.json(await Video.find().sort({ createdAt: -1 })));

const upload = multer({ dest: 'uploads/' });
app.post('/videos', upload.single('video'), async (req, res) => {
  const { title, author } = req.body;
  const thumb = req.file ? req.file.filename : 'default.png';
  const v = await Video.create({ title, author, thumb, avatar: `https://i.pravatar.cc/40?u=${author}`, age: 'Just now' });
  io.emit('video:new', v);
  res.json(v);
});

app.patch('/videos/:id/views', async (req, res) => {
  const v = await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
  io.emit('video:view', { id: v._id, views: v.views });
  res.sendStatus(204);
});

/* ------ Socket ------ */
io.on('connection', s => console.log('client', s.id));

/* ------ Serve the single-file front-end ------ */
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'StreamChannel.html')));

/* ------ Start ------ */
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`API + HTML on ${PORT}`));
