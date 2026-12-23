/* CURSOR */
const cursor = document.getElementById('cursor');
if (cursor) {
    document.addEventListener('mousemove', e => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
    });
}

/* BACKGROUND */
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
}
resize();
window.addEventListener('resize', resize);

let pts = [...Array(80)].map(() => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - .5) * .4,
    vy: (Math.random() - .5) * .4
}));

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pts.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.fillStyle = '#00b4ff';
        ctx.fillRect(p.x, p.y, 2, 2);
        pts.forEach(q => {
            let d = Math.hypot(p.x - q.x, p.y - q.y);
            if (d < 120) {
                ctx.strokeStyle = `rgba(0,180,255,${1-d/120})`;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.stroke();
            }
        });
    });
    requestAnimationFrame(animate);
}
animate();

/* ===== VIDEO DATA (عدل هون فقط) ===== */
const videos = [
    { src: './video/2_5420474226219951299.mp4', tag: 'FILM' },
    { src: './video/AQOG8v4_GzDsLsXUCBnrQ_PPtyWf4CTT_xPjuNU_z8dFYB6dH8xm6F8GBXReZGoAZmdwHsUw.mp4', tag: 'COMMERCIAL' }
];

const track = document.getElementById('track');

/* CREATE VIDEOS */
videos.forEach(v => {
    const d = document.createElement('div');
    d.className = 'video';
    d.innerHTML = `
    <span class="tag">${v.tag}</span>
    <video src="${v.src}" muted loop playsinline></video>
  `;
    track.appendChild(d);
});

/* FULLSCREEN + INTERACTIONS */
function playVideo(video) {
    const playback = video.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
}

const fs = document.getElementById('fs');
const fsVideo = document.getElementById('fsVideo');
const closeBtn = document.getElementById('close');

document.querySelectorAll('.video').forEach(card => {
    const v = card.querySelector('video');

    card.addEventListener('mouseenter', () => {
        if (v.readyState >= 2) playVideo(v);
    });

    card.addEventListener('mouseleave', () => {
        v.pause();
        card.style.transform = 'scale(1)';
    });

    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `scale(1.1) rotateX(${-y*10}deg) rotateY(${x*10}deg)`;
    });

    card.addEventListener('click', () => {
        fsVideo.src = v.src;
        fs.style.display = 'flex';
        playVideo(fsVideo);
    });
});

/* CLOSE + KEYBOARD UX */
function closeFS() {
    fsVideo.pause();
    fs.style.display = 'none';
}

closeBtn.onclick = closeFS;

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeFS();
    if (e.key === ' ' && fs.style.display === 'flex') {
        e.preventDefault();
        fsVideo.paused ? playVideo(fsVideo) : fsVideo.pause();
    }
});