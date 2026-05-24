// ============================================
// ARYAN KELWA PORTFOLIO — main.js
// ============================================

// ── Three.js Scene Setup ──────────────────
let scene, camera, renderer, clock;
let particles, linesMesh;
let mouseX = 0, mouseY = 0;
let scrollY = 0;
let animationId;

// ── Load Environment Variables ────────────
async function loadEnv() {
  try {
    const res = await fetch('/api/config');
    window.ENV = await res.json();
  } catch (err) {
    console.error("Failed to load environment variables", err);
  }
}

function initThree() {
  const canvas = document.getElementById("bg-canvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x04040f, 1);

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x04040f, 0.012);

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.z = 35;

  clock = new THREE.Clock();

  buildParticles();
  buildNetworkLines();

  animate();
}

function buildParticles() {
  const count = 1200;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 120;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 120;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 80;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.userData.velocities = Array.from({ length: count }, () => [
    (Math.random() - 0.5) * 0.012,
    (Math.random() - 0.5) * 0.012,
    (Math.random() - 0.5) * 0.006,
  ]);

  // Single mono purple — no vertexColors
  const mat = new THREE.PointsMaterial({
    color: 0x7f6fff,
    size: 0.28,
    transparent: true,
    opacity: 0.65,
    sizeAttenuation: true,
  });
  particles = new THREE.Points(geo, mat);
  scene.add(particles);
}

function buildNetworkLines() {
  const nodes = Array.from({ length: 24 }, () => [
    (Math.random() - 0.5) * 60,
    (Math.random() - 0.5) * 50,
    (Math.random() - 0.5) * 40,
  ]);
  const linePositions = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i][0] - nodes[j][0], dy = nodes[i][1] - nodes[j][1], dz = nodes[i][2] - nodes[j][2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 20) {
        linePositions.push(...nodes[i], ...nodes[j]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(linePositions, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x5540cc, transparent: true, opacity: 0.12 });
  linesMesh = new THREE.LineSegments(geo, mat);
  scene.add(linesMesh);

  // Node dots
  nodes.forEach(n => {
    const sg = new THREE.SphereGeometry(0.3, 8, 8);
    const sm = new THREE.MeshBasicMaterial({ color: 0x7f6fff, transparent: true, opacity: 0.5 });
    const s = new THREE.Mesh(sg, sm);
    s.position.set(...n);
    scene.add(s);
  });
}


function animate() {
  animationId = requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Animate particles
  const pos = particles.geometry.attributes.position.array;
  const vel = particles.geometry.userData.velocities;
  for (let i = 0; i < vel.length; i++) {
    pos[i * 3] += vel[i][0];
    pos[i * 3 + 1] += vel[i][1];
    pos[i * 3 + 2] += vel[i][2];
    if (Math.abs(pos[i * 3]) > 60) vel[i][0] *= -1;
    if (Math.abs(pos[i * 3 + 1]) > 60) vel[i][1] *= -1;
    if (Math.abs(pos[i * 3 + 2]) > 40) vel[i][2] *= -1;
  }
  particles.geometry.attributes.position.needsUpdate = true;
  particles.rotation.y = t * 0.04 + mouseX * 0.04;
  particles.rotation.x = mouseY * 0.025;

  linesMesh.rotation.y = t * 0.025 + mouseX * 0.02;
  linesMesh.rotation.x = mouseY * 0.015;

  // Subtle camera drift
  camera.position.x += (mouseX * 3 - camera.position.x) * 0.03;
  camera.position.y += (-mouseY * 2 - scrollY * 0.015 - camera.position.y) * 0.03;
  camera.lookAt(0, -scrollY * 0.015, 0);

  renderer.render(scene, camera);
}

// ── Events ────────────────────────────────
document.addEventListener("mousemove", e => {
  mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

window.addEventListener("scroll", () => { scrollY = window.scrollY; });

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ── Navigation ────────────────────────────
function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: "smooth" });
}

// Highlight active nav link on scroll
const sections = ["hero", "experience", "projects", "skills", "education", "contact"];
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
      const link = document.querySelector(`.nav-link[data-section="${e.target.id}"]`);
      if (link) link.classList.add("active");
    }
  });
}, { threshold: 0.4 });

// ── Contact Form → Google Sheets ──────────
async function submitContactForm(e) {
  e.preventDefault();
  const form = document.getElementById("contact-form");
  const btn = document.getElementById("submit-btn");
  const statusEl = document.getElementById("form-status");

  const data = {
    name: document.getElementById("f-name").value.trim(),
    email: document.getElementById("f-email").value.trim(),
    company: document.getElementById("f-company").value.trim(),
    subject: document.getElementById("f-subject").value,
    message: document.getElementById("f-message").value.trim(),
    timestamp: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
  };

  if (!data.name || !data.email || !data.message) {
    showStatus("Please fill in all required fields.", "error");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Sending…";

  const webhookUrl = window.ENV?.GOOGLE_SHEET_WEBHOOK_URL;

  if (!webhookUrl || webhookUrl.includes("YOUR_SCRIPT_ID")) {
    // Demo mode — just simulate success
    await new Promise(r => setTimeout(r, 1200));
    showStatus("✓ Message received! (Demo mode — connect Google Sheets in env.js)", "success");
    form.reset();
    btn.disabled = false;
    btn.textContent = "Send message";
    return;
  }

  try {
    await fetch(webhookUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    showStatus("✓ Message sent! I'll get back to you soon.", "success");
    form.reset();
  } catch (err) {
    showStatus("Something went wrong. Please email me directly.", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Send message";
  }
}

function showStatus(msg, type) {
  const el = document.getElementById("form-status");
  el.textContent = msg;
  el.className = "form-status " + type;
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 5000);
}

// ── Scroll reveal ─────────────────────────
function initReveal() {
  const cards = document.querySelectorAll(".reveal");
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("revealed");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  cards.forEach(c => io.observe(c));
}

// ── Boot ──────────────────────────────────
window.addEventListener("DOMContentLoaded", async () => {
  await loadEnv();
  initThree();
  initReveal();
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
  document.getElementById("contact-form").addEventListener("submit", submitContactForm);

  // Mobile nav toggle
  document.getElementById("hamburger")?.addEventListener("click", () => {
    document.getElementById("nav-menu").classList.toggle("open");
  });
});