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

  // Pick canvas background from current theme
  const canvasClear = getComputedStyle(document.documentElement)
    .getPropertyValue('--canvas-clear').trim();
  renderer.setClearColor(canvasClear || '#04040f', 1);

  scene = new THREE.Scene();
  const fogColor = getComputedStyle(document.documentElement)
    .getPropertyValue('--canvas-fog').trim() || '#04040f';
  scene.fog = new THREE.FogExp2(fogColor, 0.012);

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

// ── Theme Toggle ──────────────────────────
const THEMES = [
  { key: 'dark',   icon: '🌙', label: 'Dark' },
  { key: 'light',  icon: '☀️',  label: 'Light' },
  { key: 'normal', icon: '🌌', label: 'Normal' },
];

function applyTheme(themeKey) {
  document.documentElement.setAttribute('data-theme', themeKey);
  localStorage.setItem('portfolio-theme', themeKey);

  // Update Three.js canvas background & fog to match new theme
  if (renderer && scene) {
    const clearColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--canvas-clear').trim();
    renderer.setClearColor(clearColor || '#04040f', 1);
    if (scene.fog) {
      scene.fog.color.set(clearColor || '#04040f');
    }
  }

  // Also update body background immediately for smooth transition
  document.body.style.background = getComputedStyle(document.documentElement)
    .getPropertyValue('--bg').trim();
  document.body.style.color = getComputedStyle(document.documentElement)
    .getPropertyValue('--text-primary').trim();
}

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  const iconEl = btn.querySelector('.theme-icon');
  const labelEl = btn.querySelector('.theme-label');

  // Load saved preference
  const saved = localStorage.getItem('portfolio-theme') || 'dark';
  let currentIdx = THEMES.findIndex(t => t.key === saved);
  if (currentIdx < 0) currentIdx = 0;

  function render() {
    const t = THEMES[currentIdx];
    iconEl.textContent = t.icon;
    labelEl.textContent = t.label;
    applyTheme(t.key);
  }

  // Apply on load
  render();

  btn.addEventListener('click', () => {
    // Spin icon cleanly using CSS keyframes
    iconEl.classList.remove('spin-animation');
    void iconEl.offsetWidth; // Force reflow to restart animation
    iconEl.classList.add('spin-animation');

    currentIdx = (currentIdx + 1) % THEMES.length;
    render();
  });
}

// ── Boot ──────────────────────────────────
window.addEventListener("DOMContentLoaded", async () => {
  await loadEnv();
  initThemeToggle();  // Apply theme BEFORE Three.js so colors are ready
  initThree();
  initReveal();
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
  document.getElementById("contact-form").addEventListener("submit", submitContactForm);

  // Initialize new interactive widgets
  initHeroTerminal();
  initExperienceFlow();
  initProjectDemos();

  // Mobile nav toggle
  document.getElementById("hamburger")?.addEventListener("click", () => {
    document.getElementById("nav-menu").classList.toggle("open");
  });
});

// ── Hero Terminal Simulator ────────────────
const PROJECT_PIPELINES = [
  // 1. LLM Finetuning (LoRA)
  [
    { type: 'cmd', text: 'pip install -q transformers peft trl accelerate bitsandbytes' },
    { type: 'log', text: 'Downloading dependencies: transformers, peft, trl...' },
    { type: 'success', text: '✓ Successfully installed 5 packages.' },
    { type: 'cmd', text: 'python train.py --model llama-3-8b --dataset ./ads_data.jsonl --lora' },
    { type: 'log', text: 'Loading base model: meta-llama/Meta-Llama-3-8B-Instruct...' },
    { type: 'log', text: 'Applying LoRA adapters (r=16, alpha=32, target_modules=q_proj,v_proj)...' },
    { type: 'log', text: 'Epoch 1/3 | Step 50/300 | Loss: 2.140 | Grad Norm: 0.95' },
    { type: 'log', text: 'Epoch 2/3 | Step 150/300 | Loss: 1.256 | Grad Norm: 0.62' },
    { type: 'log', text: 'Epoch 3/3 | Step 300/300 | Loss: 0.785 | Grad Norm: 0.38' },
    { type: 'success', text: '✓ LoRA training finished. Saved adapter checkpoints to ./results/' },
    { type: 'cmd', text: 'python evaluate.py --checkpoint ./results --benchmark gsm8k' },
    { type: 'log', text: 'Running evaluations on 1,319 test samples...' },
    { type: 'success', text: '✓ Benchmark Accuracy: 78.4% (Baseline Llama-3: 64.2%)' },
    { type: 'cmd', text: 'huggingface-cli upload aryankelwa/llama3-marketing ./results' },
    { type: 'log', text: 'Uploading model weights...' },
    { type: 'success', text: '✓ Upload complete: huggingface.co/aryankelwa/llama3-marketing' },
    { type: 'cmd', text: 'python serve.py --model ./results --port 8080' },
    { type: 'log', text: 'Starting vLLM serving engine...' },
    { type: 'success', text: '✓ API server active at http://localhost:8080 (Ready for inference)' }
  ],
  // 2. Image Classification (ResNet50)
  [
    { type: 'cmd', text: 'pip install -q torch torchvision timm pillow' },
    { type: 'log', text: 'Installing PyTorch image libraries...' },
    { type: 'success', text: '✓ PyTorch, TorchVision and TIMM installed.' },
    { type: 'cmd', text: 'python train_classifier.py --model resnet50 --dataset ./medical_images/' },
    { type: 'log', text: 'Found 10,240 images in dataset. Splitting 80/20 train/validation...' },
    { type: 'log', text: 'Epoch 1/5 | Train Loss: 0.542 | Val Loss: 0.320 | Val Acc: 88.5%' },
    { type: 'log', text: 'Epoch 3/5 | Train Loss: 0.218 | Val Loss: 0.180 | Val Acc: 93.8%' },
    { type: 'log', text: 'Epoch 5/5 | Train Loss: 0.084 | Val Loss: 0.092 | Val Acc: 96.4%' },
    { type: 'success', text: '✓ ResNet50 classifier training complete. Saving weights...' },
    { type: 'cmd', text: 'python export_onnx.py --model ./resnet50_best.pt --output model.onnx' },
    { type: 'log', text: 'Exporting execution graph to ONNX format...' },
    { type: 'success', text: '✓ ONNX model compiled. Saved model.onnx for production deployment.' }
  ],
  // 3. RAG Vector Database Ingestion (ChromaDB)
  [
    { type: 'cmd', text: 'pip install -q chromadb langchain langchain-openai pypdf' },
    { type: 'log', text: 'Installing Chroma vector database & LangChain tools...' },
    { type: 'success', text: '✓ Ingestion environment packages installed.' },
    { type: 'cmd', text: 'python ingest_docs.py --dir ./knowledge_base/ --db chromadb' },
    { type: 'log', text: 'Parsing PDF and markdown files from ./knowledge_base/ ...' },
    { type: 'log', text: 'Chunking texts (chunk_size=500, overlap=50). Generated 450 nodes.' },
    { type: 'log', text: 'Generating embeddings via OpenAI text-embedding-3-small...' },
    { type: 'success', text: '✓ Vectorized and indexed 450 document chunks in Chroma DB.' },
    { type: 'cmd', text: 'python query_rag.py --query "Explain our pipeline ROI metrics"' },
    { type: 'log', text: 'Querying Chroma index. Retrieving 3 matching context documents...' },
    { type: 'success', text: '✓ Context found. RAG pipeline response: "ROI metrics show 22% boost..."' }
  ],
  // 4. Object Detection (YOLOv8)
  [
    { type: 'cmd', text: 'pip install -q ultralytics opencv-python' },
    { type: 'log', text: 'Installing YOLOv8 package dependencies...' },
    { type: 'success', text: '✓ Ultralytics and CV2 successfully installed.' },
    { type: 'cmd', text: 'yolo detect train data=coco8.yaml model=yolov8n.pt epochs=5' },
    { type: 'log', text: 'Downloading yolov8n.pt from Ultralytics cloud assets...' },
    { type: 'log', text: 'Epoch 1/5 | box_loss: 1.254 | cls_loss: 1.482 | dfl_loss: 1.050 | mAP50: 0.652' },
    { type: 'log', text: 'Epoch 3/5 | box_loss: 0.985 | cls_loss: 1.112 | dfl_loss: 0.940 | mAP50: 0.785' },
    { type: 'log', text: 'Epoch 5/5 | box_loss: 0.742 | cls_loss: 0.814 | dfl_loss: 0.820 | mAP50: 0.884' },
    { type: 'success', text: '✓ YOLOv8 model training complete. Saved to runs/detect/train/' },
    { type: 'cmd', text: 'python export_tensorrt.py --weights runs/detect/best.pt' },
    { type: 'log', text: 'Converting PyTorch weights to TensorRT Engine...' },
    { type: 'success', text: '✓ TensorRT engine compiled for high-speed edge GPU inference.' }
  ],
  // 5. Time Series Forecasting (Prophet)
  [
    { type: 'cmd', text: 'pip install -q prophet pandas scikit-learn matplotlib' },
    { type: 'log', text: 'Installing time series forecasting stack...' },
    { type: 'success', text: '✓ Prophet and pandas forecasting tools active.' },
    { type: 'cmd', text: 'python forecast_sales.py --data ./sales.csv --horizon 30' },
    { type: 'log', text: 'Preprocessing historical sales. Found 3 years of daily data points.' },
    { type: 'log', text: 'Detecting seasonal components and holiday effects...' },
    { type: 'log', text: 'Fitting Facebook Prophet forecasting model...' },
    { type: 'success', text: '✓ Model fitted. Generating predictions for next 30 days...' },
    { type: 'log', text: 'Backtest evaluation metrics: MASE: 0.54 | RMSE: 124.50' },
    { type: 'success', text: '✓ Forecast generated. Plot saved to ./plots/sales_forecast.png' }
  ],
  // 6. Sentiment Analysis (BERT Fine-tuning)
  [
    { type: 'cmd', text: 'pip install -q transformers datasets evaluate scikit-learn' },
    { type: 'log', text: 'Installing Hugging Face training hub libraries...' },
    { type: 'success', text: '✓ Hugging Face Transformers and Datasets active.' },
    { type: 'cmd', text: 'python fine_tune_bert.py --model bert-base-uncased --dataset ./reviews.csv' },
    { type: 'log', text: 'Tokenizing dataset using BertTokenizerFast...' },
    { type: 'log', text: 'Epoch 1/3 | Step 100/1000 | Loss: 0.421 | F1 Accuracy: 84.5%' },
    { type: 'log', text: 'Epoch 2/3 | Step 500/1000 | Loss: 0.220 | F1 Accuracy: 88.9%' },
    { type: 'log', text: 'Epoch 3/3 | Step 1000/1000 | Loss: 0.112 | F1 Accuracy: 91.8%' },
    { type: 'success', text: '✓ BERT fine-tuning completed. Saved weights to ./model_output/' },
    { type: 'cmd', text: 'python evaluate_sentiment.py --model ./model_output' },
    { type: 'success', text: '✓ Evaluation F1-Score: 91.24% on validation set.' }
  ],
  // 7. Customer Segmentation (K-Means Clustering)
  [
    { type: 'cmd', text: 'pip install -q pandas scikit-learn seaborn' },
    { type: 'log', text: 'Installing scientific data analysis packages...' },
    { type: 'success', text: '✓ Pandas, Scikit-learn and Seaborn installed.' },
    { type: 'cmd', text: 'python segment_customers.py --data ./transactions.csv --k 5' },
    { type: 'log', text: 'Standardizing features using StandardScaler...' },
    { type: 'log', text: 'Computing within-cluster sum of squares (WCCS) for elbow curves...' },
    { type: 'log', text: 'Fitting KMeans model with k=5 clusters...' },
    { type: 'success', text: '✓ Customer segments created successfully.' },
    { type: 'log', text: 'Segments profile: Cluster 0: 1,420 (High-Spenders) | Cluster 1: 3,110 (Churn-Risks)' },
    { type: 'success', text: '✓ Saved cluster profiles and plots to ./reports/segments.png' }
  ],
  // 8. Recommendation System (Collaborative Filtering)
  [
    { type: 'cmd', text: 'pip install -q surprise pandas numpy' },
    { type: 'log', text: 'Installing collaborative filtering libraries...' },
    { type: 'success', text: '✓ Surprise recommender library installed.' },
    { type: 'cmd', text: 'python train_recommender.py --dataset ml-latest-small --epochs 10' },
    { type: 'log', text: 'Parsing user-item ratings matrix. Found 100,836 ratings...' },
    { type: 'log', text: 'Fitting collaborative filtering model (Matrix Factorization)...' },
    { type: 'log', text: 'Epoch 5/10 | Loss: 0.8142 | Val RMSE: 0.8920' },
    { type: 'log', text: 'Epoch 10/10 | Loss: 0.6512 | Val RMSE: 0.8542' },
    { type: 'success', text: '✓ Recommender model converged. Saving item matrices...' },
    { type: 'success', text: '✓ Generated top-10 recommendations for all test users.' }
  ],
  // 9. Credit Risk Classification (XGBoost)
  [
    { type: 'cmd', text: 'pip install -q xgboost scikit-learn imbalanced-learn' },
    { type: 'log', text: 'Installing machine learning classifiers & resamplers...' },
    { type: 'success', text: '✓ XGBoost and Imbalanced-Learn installed.' },
    { type: 'cmd', text: 'python train_xgboost.py --data ./credit_risk.csv --target default' },
    { type: 'log', text: 'Imputing missing fields. Encoding categorical features...' },
    { type: 'log', text: 'Running XGBoost Classifier with SMOTE oversampling...' },
    { type: 'log', text: 'Cross-Validation Results: Train ROC-AUC: 0.942 | Test ROC-AUC: 0.885' },
    { type: 'success', text: '✓ XGBoost training complete. Feature importances calculated.' },
    { type: 'success', text: '✓ Saved credit risk model to ./models/xgboost_risk.pkl' }
  ],
  // 10. Voice Synthesis (TTS Model Training)
  [
    { type: 'cmd', text: 'pip install -q coqui-tts soundfile scipy' },
    { type: 'log', text: 'Installing voice synthesis package dependencies...' },
    { type: 'success', text: '✓ Coqui-TTS engine active.' },
    { type: 'cmd', text: 'python train_tts.py --config ./config.json --dataset ./wavs/' },
    { type: 'log', text: 'Loading audio config. Extracting linear and mel spectrograms...' },
    { type: 'log', text: 'Epoch 1/10 | Generator Loss: 4.821 | Discriminator Loss: 1.954' },
    { type: 'log', text: 'Epoch 5/10 | Generator Loss: 3.120 | Discriminator Loss: 1.420' },
    { type: 'log', text: 'Epoch 10/10 | Generator Loss: 2.341 | Discriminator Loss: 1.056' },
    { type: 'success', text: '✓ TTS model checkpoint saved. Audio checkpoints validated.' },
    { type: 'success', text: '✓ Synthesized test utterance: "AI voice agent is now online."' }
  ]
];

function initHeroTerminal() {
  const term = document.getElementById('terminal-output');
  if (!term) return;

  function getNewPipeline() {
    const proj = PROJECT_PIPELINES[Math.floor(Math.random() * PROJECT_PIPELINES.length)];
    return [
      { type: 'cmd', text: 'python -m venv venv && source venv/bin/activate' },
      { type: 'log', text: 'Activated virtual environment (venv)' },
      ...proj
    ];
  }

  let currentLogs = getNewPipeline();
  let logIndex = 2; // Start after first 2 commands which are already in HTML

  function appendLog(line) {
    let htmlLine = '';
    if (line.type === 'cmd') {
      htmlLine = `<span class="term-accent">guest@aryan-portfolio</span>:<span class="term-cmd">~</span>$ ${line.text}<br>`;
    } else if (line.type === 'log') {
      htmlLine = `<span class="term-log">${line.text}</span><br>`;
    } else if (line.type === 'success') {
      htmlLine = `<span class="term-success">${line.text}</span><br>`;
    } else if (line.type === 'warn') {
      htmlLine = `<span class="term-warn">${line.text}</span><br>`;
    }

    term.insertAdjacentHTML('beforeend', htmlLine);
    term.scrollTop = term.scrollHeight;
  }

  function nextStep() {
    if (logIndex >= currentLogs.length) {
      // Clear console and start over with a new random project pipeline
      currentLogs = getNewPipeline();
      term.innerHTML = `
        <span class="term-accent">guest@aryan-portfolio</span>:<span class="term-cmd">~</span>$ ${currentLogs[0].text}<br>
        <span class="term-log">${currentLogs[1].text}</span><br>
      `;
      logIndex = 2;
      setTimeout(nextStep, 2500);
      return;
    }

    const currentLog = currentLogs[logIndex];
    appendLog(currentLog);
    logIndex++;

    // Calculate delay based on step type
    let delay = 1000;
    if (currentLog.type === 'cmd') delay = 1400;
    else if (currentLog.type === 'log') delay = 800;
    else if (currentLog.type === 'success') delay = 1200;

    setTimeout(nextStep, delay);
  }

  // Start typewriter loop
  setTimeout(nextStep, 2000);
}

// ── Experience Flow Schema Toggle ──────────
function initExperienceFlow() {
  const btn = document.getElementById('flow-toggle-btn');
  const schema = document.getElementById('agent-flow-schema');
  if (btn && schema) {
    btn.addEventListener('click', () => {
      schema.classList.toggle('open');
      btn.textContent = schema.classList.contains('open') 
        ? 'Hide Agent Flow ↑' 
        : 'Show Agent Flow ↓';
    });
  }
}

// ── Project Interactive Demos ──────────────
function initProjectDemos() {
  // ── Drawer Toggles ────────────────────────
  const mktBtn = document.getElementById('marketing-demo-btn');
  const mktDrawer = document.getElementById('marketing-demo');
  if (mktBtn && mktDrawer) {
    mktBtn.addEventListener('click', () => {
      mktDrawer.classList.toggle('open');
      mktBtn.classList.toggle('active');
    });
  }

  const riskBtn = document.getElementById('risk-demo-btn');
  const riskDrawer = document.getElementById('risk-demo');
  if (riskBtn && riskDrawer) {
    riskBtn.addEventListener('click', () => {
      riskDrawer.classList.toggle('open');
      riskBtn.classList.toggle('active');
    });
  }

  // ── Project 1: Copywriting Generator Demo ──
  const runMktBtn = document.getElementById('run-marketing-btn');
  const mktConsole = document.getElementById('marketing-console-logs');
  if (runMktBtn && mktConsole) {
    runMktBtn.addEventListener('click', () => {
      const prodName = document.getElementById('demo-prod-name').value.trim() || 'SmartAgent CRM';
      const prodCat = document.getElementById('demo-prod-cat').value;
      const tone = document.getElementById('demo-tone').value;

      runMktBtn.disabled = true;
      runMktBtn.textContent = 'Generating...';
      mktConsole.innerHTML = `[SYSTEM] Invoking Llama-3-8B-Instruct...\n[SYSTEM] Loading prompt template for Category: [${prodCat}]...\n[SYSTEM] Formatting parameters with Tone: [${tone}]...`;
      mktConsole.scrollTop = mktConsole.scrollHeight;

      setTimeout(() => {
        mktConsole.innerHTML += `\n[SYSTEM] Temperature set to 0.7. Generating creative completions...`;
        mktConsole.scrollTop = mktConsole.scrollHeight;

        setTimeout(() => {
          let adCopy = '';
          if (prodCat === 'saas') {
            if (tone === 'witty') {
              adCopy = `🎉 Let's be real: your spreadsheet isn't a CRM. Upgrade to ${prodName}! It's like having an AI sidekick that actually answers your emails and automates lead routing. Claim your free trial today!`;
            } else if (tone === 'bold') {
              adCopy = `🔥 Stop losing 40% of your sales pipeline to slow responses! ${prodName} automates customer activation instantly. Scale your business, not your overhead. Try it now.`;
            } else {
              adCopy = `📈 ${prodName} provides enterprise-grade CRM automation. Boost team efficiency by 40% and cut pipeline response latency. Schedule a technical demo.`;
            }
          } else if (prodCat === 'ecommerce') {
            if (tone === 'witty') {
              adCopy = `✨ Add to cart. Feel awesome. Repeat. ${prodName} brings premium quality straight to your door. Warning: Might cause extreme satisfaction!`;
            } else if (tone === 'bold') {
              adCopy = `⏰ SELLING OUT FAST! Get 30% off ${prodName} today only. Don't wait — thousands are upgrading their experience right now!`;
            } else {
              adCopy = `💼 Premium materials. Exquisite craftsmanship. Shop the latest ${prodName} collection online with secure checkout and express global delivery.`;
            }
          } else if (prodCat === 'fitness') {
            if (tone === 'witty') {
              adCopy = `💪 Your couch misses you, but your fitness goals miss you more! Start ${prodName} and crush your personal records. Sweat is just fat crying.`;
            } else if (tone === 'bold') {
              adCopy = `⚡ NO EXCUSES. Build your dream body in 8 weeks with ${prodName}. Start today and unlock personalized training structures!`;
            } else {
              adCopy = `🧘 Achieved balanced health and peak performance with ${prodName}. Personalized plans backed by sports science. Begin your journey.`;
            }
          } else {
            // Gaming
            if (tone === 'witty') {
              adCopy = `🎮 Warning: ${prodName} will ruin your sleep schedule! Customize your hero, battle in real-time, and climb the global leaderboards. Download free!`;
            } else if (tone === 'bold') {
              adCopy = `⚔️ ARE YOU READY TO CONQUER? Enter the arena in ${prodName} and join millions in guild wars. Play free now!`;
            } else {
              adCopy = `🏆 Experience the next generation of mobile role-playing games with ${prodName}. Stunning 3D visuals and immersive real-time strategy.`;
            }
          }

          mktConsole.innerHTML += `\n\n🎯 [GENERATED AD COPY]:\n"${adCopy}"\n\n[SYSTEM] Generation completed in 1.1s.`;
          mktConsole.scrollTop = mktConsole.scrollHeight;
          runMktBtn.disabled = false;
          runMktBtn.textContent = 'Generate AI Ad Copies';
        }, 800);
      }, 700);
    });
  }

  // ── Project 2: Prediction & Risk Simulation ──
  const runRiskBtn = document.getElementById('run-risk-btn');
  const resetRiskBtn = document.getElementById('reset-risk-btn');
  const alertLog = document.getElementById('risk-alerts-log');
  const winProbVal = document.getElementById('risk-win-prob');
  const hedgeStateVal = document.getElementById('risk-hedging-status');
  const exposureVal = document.getElementById('risk-exposure');
  
  const chartPath = document.getElementById('chart-path');
  const chartDot = document.getElementById('chart-dot');

  let simulationInterval = null;

  if (runRiskBtn && resetRiskBtn && alertLog) {
    runRiskBtn.addEventListener('click', () => {
      runRiskBtn.disabled = true;
      resetRiskBtn.disabled = true;
      alertLog.textContent = '⚽ Match kicked off! Simulating live events...';
      
      let minutes = 0;
      let probability = 75; 
      let exposure = 1000.00; 
      let hedgingActive = false;
      let dataPoints = [{ x: 0, y: 75 }];
      
      winProbVal.textContent = '75%';
      winProbVal.style.color = 'var(--teal)';
      hedgeStateVal.textContent = 'INACTIVE';
      hedgeStateVal.style.color = 'var(--text-dim)';
      exposureVal.textContent = '$1,000.00';
      exposureVal.style.color = 'var(--text-primary)';

      function updateSVGChart() {
        const width = 400;
        const height = 150;
        const maxPoints = 90;
        
        let pathD = '';
        dataPoints.forEach((p, idx) => {
          const xPos = (p.x / maxPoints) * width;
          const yPos = 135 - (p.y / 100) * 120;
          
          if (idx === 0) pathD = `M ${xPos} ${yPos}`;
          else pathD += ` L ${xPos} ${yPos}`;
          
          if (idx === dataPoints.length - 1) {
            chartDot.setAttribute('cx', xPos);
            chartDot.setAttribute('cy', yPos);
            chartDot.style.display = 'block';
          }
        });
        
        chartPath.setAttribute('d', pathD);
      }
      
      updateSVGChart();

      simulationInterval = setInterval(() => {
        minutes += 3;
        
        let change = (Math.random() - 0.54) * 11; 
        if (minutes >= 40 && minutes <= 55 && Math.random() > 0.45) {
          change = -16 - Math.random() * 8;
        }
        
        probability = Math.max(5, Math.min(99, Math.round(probability + change)));
        dataPoints.push({ x: minutes, y: probability });
        updateSVGChart();
        
        winProbVal.textContent = `${probability}%`;
        
        if (probability > 50) winProbVal.style.color = 'var(--teal)';
        else if (probability > 30) winProbVal.style.color = 'var(--amber)';
        else winProbVal.style.color = 'var(--pink)';
        
        if (probability <= 30 && !hedgingActive) {
          hedgingActive = true;
          hedgeStateVal.textContent = 'ACTIVE';
          hedgeStateVal.style.color = 'var(--pink)';
          alertLog.textContent = `⚠️ [${minutes}'] Win Prob dropped to ${probability}%! Risk threshold breached. AUTOMATIC HEDGING TRIGGERED.`;
          alertLog.style.color = 'var(--pink)';
          
          exposure = Math.round(exposure * 0.15 * 100) / 100; 
          exposureVal.textContent = `$${exposure.toFixed(2)} (Hedged)`;
          exposureVal.style.color = 'var(--pink)';
          
          chartPath.setAttribute('stroke', 'var(--pink)');
          chartDot.setAttribute('fill', 'var(--pink)');
        } else if (probability > 45 && hedgingActive) {
          alertLog.textContent = `ℹ️ [${minutes}'] Prob recovered to ${probability}%. Hedging holds lock exposure at safe level.`;
          alertLog.style.color = 'var(--text-secondary)';
        } else if (!hedgingActive) {
          alertLog.textContent = `⚽ [${minutes}'] Match running. Win Probability: ${probability}%. Exposure safe.`;
          alertLog.style.color = 'var(--text-secondary)';
        }
        
        if (minutes >= 90) {
          clearInterval(simulationInterval);
          runRiskBtn.disabled = false;
          resetRiskBtn.disabled = false;
          
          if (hedgingActive) {
            alertLog.textContent = `🏁 Full Time (90'). Hedging system successfully limited maximum loss to $${(1000 - exposure).toFixed(2)}. Net exposure saved!`;
            alertLog.style.color = 'var(--teal)';
          } else {
            alertLog.textContent = `🏁 Full Time (90'). Player won the match! Total payout: $${(exposure * 1.5).toFixed(2)}. No hedging required.`;
            alertLog.style.color = 'var(--teal)';
          }
        }
      }, 150);
    });

    resetRiskBtn.addEventListener('click', () => {
      clearInterval(simulationInterval);
      runRiskBtn.disabled = false;
      resetRiskBtn.disabled = true;
      
      winProbVal.textContent = '--%';
      winProbVal.style.color = 'var(--purple)';
      hedgeStateVal.textContent = 'INACTIVE';
      hedgeStateVal.style.color = 'var(--text-dim)';
      exposureVal.textContent = '$0.00';
      exposureVal.style.color = 'var(--text-primary)';
      
      chartPath.setAttribute('d', '');
      chartPath.setAttribute('stroke', 'var(--teal)');
      chartDot.setAttribute('fill', 'var(--teal)');
      chartDot.style.display = 'none';
      
      alertLog.textContent = 'Ready to start live probability match simulation.';
      alertLog.style.color = 'var(--text-secondary)';
    });
  }
}