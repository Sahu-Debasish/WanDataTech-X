/* ═══════════════════════════════════════════════════════
   WandataTech-X | Main JavaScript
   ═══════════════════════════════════════════════════════ */

// ── Particle System ──────────────────────────────────────
(function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let W, H;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createParticle() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.4 + 0.1
    };
  }

  function init() {
    resize();
    particles = Array.from({ length: 80 }, createParticle);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0, 198, 255, ${0.06 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    // Draw particles
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 198, 255, ${p.alpha})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); });
  init();
  draw();
})();


// ── Character Counter ──────────────────────────────────────
const textarea = document.getElementById('job-desc');
const charCount = document.getElementById('char-count');

textarea.addEventListener('input', () => {
  charCount.textContent = textarea.value.length;
});


// ── Example Job Descriptions ───────────────────────────────
const EXAMPLES = {
  datascience: {
    title: "Senior Data Scientist",
    desc: `We are looking for a Senior Data Scientist to join our AI/ML team. 

Responsibilities:
- Develop and deploy machine learning models using Python, TensorFlow, and PyTorch
- Work with large datasets using SQL, Pandas, and Spark
- Build data pipelines and ETL processes
- Collaborate with cross-functional teams including product managers and engineers
- Design A/B tests and analyze results using statistical methods
- Experience with NLP and computer vision is a plus
- Deploy models on AWS using Docker and Kubernetes
- Communicate findings to stakeholders through data visualization with Tableau and Power BI

Requirements:
- 5+ years of experience in data science or machine learning
- Strong knowledge of Python, R, and SQL
- Experience with cloud platforms (AWS, GCP, or Azure)
- Familiarity with MLflow, Airflow, and CI/CD pipelines
- PhD or Master's degree in Computer Science, Statistics, or related field
- Strong communication and problem-solving skills
- Experience with Agile/Scrum methodologies`
  },
  fullstack: {
    title: "Full Stack Developer",
    desc: `Join our engineering team as a Full Stack Developer!

Responsibilities:
- Build responsive web applications using React, TypeScript, and Node.js
- Design and develop RESTful APIs using Express and GraphQL
- Work with PostgreSQL, MongoDB, and Redis databases
- Implement CI/CD pipelines using GitHub Actions and Jenkins
- Deploy applications on AWS using Docker and Kubernetes
- Write unit and integration tests using Jest and Cypress
- Collaborate with UX designers and product managers
- Participate in code reviews and agile ceremonies

Requirements:
- 3+ years of experience in full stack development
- Strong proficiency in JavaScript, TypeScript, React, and Node.js
- Experience with HTML, CSS, and responsive design (Tailwind, Bootstrap)
- Familiarity with Next.js or similar frameworks
- Knowledge of Git version control and GitHub
- Understanding of microservices architecture
- Experience with Agile/Scrum development process
- Strong problem-solving and communication skills`
  },
  devops: {
    title: "DevOps Engineer",
    desc: `We're hiring a DevOps Engineer to scale our infrastructure!

Responsibilities:
- Design and maintain CI/CD pipelines using Jenkins, GitHub Actions, and GitLab
- Manage cloud infrastructure on AWS and Azure using Terraform and Ansible
- Orchestrate containerized workloads with Kubernetes and Docker
- Monitor system performance using Prometheus, Grafana, and ELK stack
- Implement security best practices including OAuth, SSL/TLS, and zero trust
- Automate infrastructure using Bash, Python, and PowerShell scripts
- Manage databases including PostgreSQL, Redis, and Elasticsearch
- Implement disaster recovery and high availability solutions

Requirements:
- 4+ years of DevOps or SRE experience
- Expertise in AWS, Azure, or GCP cloud platforms
- Strong knowledge of Kubernetes, Docker, and containerization
- Experience with Infrastructure as Code (Terraform, CloudFormation)
- Proficiency in Linux/Unix systems administration
- Familiarity with SIEM tools and cybersecurity practices
- Experience with Agile and DevSecOps methodologies
- Strong collaboration and documentation skills`
  }
};

document.querySelectorAll('.example-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.example;
    const ex = EXAMPLES[key];
    document.getElementById('job-title').value = ex.title;
    textarea.value = ex.desc;
    charCount.textContent = ex.desc.length;
  });
});


// ── Analysis Engine ────────────────────────────────────────
const analyzeBtn = document.getElementById('analyze-btn');

analyzeBtn.addEventListener('click', async () => {
  const jobTitle = document.getElementById('job-title').value.trim();
  const jobDesc = textarea.value.trim();

  if (!jobTitle) { showToast('Please enter a job title', 'error'); return; }
  if (!jobDesc || jobDesc.length < 50) { showToast('Please enter a longer job description', 'error'); return; }

  setLoading(true);

  try {
    const response = await fetch('/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_title: jobTitle, job_description: jobDesc })
    });

    const data = await response.json();

    if (data.error) {
      showToast(data.error, 'error');
      setLoading(false);
      return;
    }

    renderResults(data);
  } catch (err) {
    showToast('Analysis failed. Please try again.', 'error');
  } finally {
    setLoading(false);
  }
});


// ── Render Results ──────────────────────────────────────────
function renderResults(data) {
  document.getElementById('results-empty').style.display = 'none';
  document.getElementById('results-content').style.display = 'block';

  const { keywords, categorized, stats } = data;

  // ATS Score
  const score = stats.ats_score_boost;
  document.getElementById('ats-score-val').textContent = score + '%';

  // Animate ring
  const circle = document.getElementById('score-circle');
  const scoreText = document.getElementById('score-text');
  const circumference = 314;
  const offset = circumference - (score / 100) * circumference;
  setTimeout(() => {
    circle.style.strokeDashoffset = offset;
    scoreText.textContent = score + '%';
  }, 200);

  // Stats
  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-high').textContent = stats.high_priority;
  document.getElementById('stat-medium').textContent = stats.medium_priority;

  // Categories
  const catSection = document.getElementById('categories-section');
  catSection.innerHTML = '';

  Object.entries(categorized).forEach(([cat, items]) => {
    if (items.length === 0) return;
    const block = document.createElement('div');
    block.className = 'category-block';
    block.innerHTML = `
      <div class="category-title">${cat}</div>
      <div class="category-chips">
        ${items.map(item => `
          <span class="kw-chip ${item.priority}" title="Frequency: ${item.frequency}" data-keyword="${item.keyword}" onclick="copyChip(this)">
            <span class="chip-dot"></span>
            ${item.keyword}
          </span>
        `).join('')}
      </div>
    `;
    catSection.appendChild(block);
  });

  // All Keywords chips
  const chipsContainer = document.getElementById('keywords-chips');
  chipsContainer.innerHTML = keywords.map(item =>
    `<span class="kw-chip ${item.priority}" data-keyword="${item.keyword}" onclick="copyChip(this)" title="${item.category}">
      <span class="chip-dot"></span>${item.keyword}
    </span>`
  ).join('');

  // Scroll to results
  document.getElementById('results-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}


// ── Copy Functions ──────────────────────────────────────────
function copyChip(el) {
  const kw = el.dataset.keyword;
  navigator.clipboard.writeText(kw).then(() => showToast(`"${kw}" copied!`));
}

document.getElementById('copy-all-btn').addEventListener('click', () => {
  const chips = document.querySelectorAll('#keywords-chips .kw-chip');
  const all = Array.from(chips).map(c => c.dataset.keyword).join(', ');
  navigator.clipboard.writeText(all).then(() => showToast('All keywords copied!'));
});


// ── UI Helpers ──────────────────────────────────────────────
function setLoading(state) {
  const btn = document.getElementById('analyze-btn');
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  const arrow = btn.querySelector('.btn-arrow');

  btn.disabled = state;
  text.style.display = state ? 'none' : 'inline';
  loader.style.display = state ? 'flex' : 'none';
  arrow.style.display = state ? 'none' : 'inline';
}

let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2500);
}


// ── Scroll Reveal ───────────────────────────────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.step-card').forEach((el, i) => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = `opacity 0.5s ${i * 0.1}s ease, transform 0.5s ${i * 0.1}s ease`;
  observer.observe(el);
});
