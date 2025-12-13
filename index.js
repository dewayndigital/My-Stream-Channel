<script>
  /* ======  LIVE API  ====== */
  const API = 'https://my-stream-channel.onrender.com';
  const socket = io(API);
  let videos = [];

  /* ======  REST  ====== */
  async function fetchVideos() {
    videos = await (await fetch(`${API}/videos`)).json();
    render();
  }
  async function incViews(id) {
    await fetch(`${API}/videos/${id}/views`, { method: 'PATCH' });
  }
  async function uploadVideo(file) {
    const fd = new FormData();
    fd.append('video', file);
    fd.append('title', file.name.replace(/\.[^/.]+$/, ''));
    fd.append('author', 'Streamer'); // TODO: auth
    await fetch(`${API}/videos`, { method: 'POST', body: fd });
  }

  /* ======  RENDER  ====== */
  function renderVideos(list, containerId) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    grid.innerHTML = list.map(v => `
      <div class="video-card" onclick="playVideo('${v._id}')">
        <img class="thumbnail" src="${API}/uploads/${v.thumb}" alt="${v.title}">
        <div class="info">
          <img src="${v.avatar}" alt="${v.author}">
          <div class="meta">
            <h3>${v.title}</h3>
            <p>${v.author}</p>
            <p>${v.views} views • ${v.age}</p>
          </div>
        </div>
      </div>
    `).join('');
  }
  function render() {
    const home = videos.slice(0, 50);
    const trending = [...videos].sort((a, b) => b.views - a.views).slice(0, 12);
    renderVideos(home, 'homeGrid');
    renderVideos(trending, 'trendingGrid');
  }

  /* ======  ROUTER  ====== */
  function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.sidebar a, .nav-tabs a').forEach(a => a.classList.remove('active'));
    document.getElementById(page).classList.add('active');
    document.querySelectorAll(`[data-page="${page}"]`).forEach(a => a.classList.add('active'));
  }
  document.querySelectorAll('[data-page]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      showPage(link.dataset.page);
    });
  });
  document.getElementById('uploadIcon').addEventListener('click', () => showPage('upload'));

  /* ======  SOCKET  ====== */
  socket.on('video:new', v => {
    videos.unshift(v);
    render();
  });
  socket.on('video:view', ({ id, views }) => {
    const v = videos.find(v => v._id === id);
    if (v) v.views = views;
    render();
  });

  /* ======  UI  ====== */
  document.querySelector('.menu-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  function playVideo(id) {
    incViews(id);
    alert(`Playing video ${id} – wire player here`);
  }

  /* ======  UPLOAD  ====== */
  const area = document.getElementById('uploadArea');
  const fileIn = document.getElementById('fileInput');
  const selectBtn = document.getElementById('selectBtn');
  const bar = document.querySelector('.progress-bar div');

  selectBtn.addEventListener('click', () => fileIn.click());
  area.addEventListener('dragover', e => {
    e.preventDefault();
    area.classList.add('dragover');
  });
  area.addEventListener('dragleave', () => area.classList.remove('dragover'));
  area.addEventListener('drop', e => {
    e.preventDefault();
    area.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });
  fileIn.addEventListener('change', e => handleFiles(e.target.files));

  function handleFiles(files) {
    if (!files.length) return;
    const file = files[0];
    if (!file.type.startsWith('video/')) return alert('Please drop a video file.');
    fakeProgress();
    uploadVideo(file);
  }
  function fakeProgress() {
    bar.style.width = '0%';
    let w = 0;
    const t = setInterval(() => {
      w += Math.random() * 15;
      if (w >= 100) {
        clearInterval(t);
        bar.style.width = '100%';
        setTimeout(() => bar.style.width = '0%', 600);
      } else bar.style.width = w + '%';
    }, 200);
  }

  /* ======  START  ====== */
  fetchVideos();
</script>
