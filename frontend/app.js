// CampusPrint & Notes — Vanilla JavaScript Frontend (Zero TypeScript, AWS Amplify Ready)

const CAMPUSES = ['IIT Bombay', 'NIT Trichy', 'BITS Pilani', 'DTU Delhi'];

const CAMPUS_SHOPS = [
  { id: 'iitb-central-lib', campus: 'IIT Bombay', name: 'Central Library Print Hub', location: 'Ground Floor, Central Library', avgWaitMins: 3 },
  { id: 'iitb-hostel-4', campus: 'IIT Bombay', name: 'Hostel 4 & 5 Stationery Express', location: 'Hostel 4 Annexe', avgWaitMins: 5 },
  { id: 'iitb-lhc-copy', campus: 'IIT Bombay', name: 'LHC Copy & Binding Center', location: 'Lecture Hall Complex, Wing B', avgWaitMins: 2 },
  { id: 'nitt-orion', campus: 'NIT Trichy', name: 'Orion Print & Bind', location: 'Orion Block Entrance', avgWaitMins: 4 },
  { id: 'bits-ipc', campus: 'BITS Pilani', name: 'IPC Print Desk', location: 'Clock Tower Wing', avgWaitMins: 3 },
  { id: 'dtu-oat', campus: 'DTU Delhi', name: 'OAT Photocopy Express', location: 'Near Open Air Theatre', avgWaitMins: 6 },
];

const SEED_JOBS = [
  {
    id: 'job_seed_1',
    token: 'CP-4812',
    campus: 'IIT Bombay',
    shopId: 'iitb-central-lib',
    shopName: 'Central Library Print Hub',
    studentName: 'Aarav Sharma',
    fileName: 'CS213_Data_Structures_Lab_Report.pdf',
    pages: 14,
    copies: 1,
    colorMode: 'bw',
    doubleSided: true,
    binding: false,
    totalAmount: 16,
    platformFee: 2,
    status: 'ready',
  },
  {
    id: 'job_seed_2',
    token: 'CP-7305',
    campus: 'IIT Bombay',
    shopId: 'iitb-hostel-4',
    shopName: 'Hostel 4 & 5 Stationery Express',
    studentName: 'Riya Verma',
    fileName: 'EE301_Signals_Assignment_3.pdf',
    pages: 8,
    copies: 2,
    colorMode: 'color',
    doubleSided: false,
    binding: true,
    totalAmount: 148,
    platformFee: 2,
    status: 'printing',
  },
];

const SEED_NOTES = [
  {
    id: 'note_seed_1',
    title: 'Data Structures & Algorithms — Complete Midsem + Endsem Pack',
    courseCode: 'CS213',
    department: 'Computer Science',
    semester: 'Sem 3',
    campus: 'IIT Bombay',
    authorName: 'Ananya Kulkarni (9.6 CPI)',
    description: 'Handwritten + LaTeX notes covering Trees, Graphs, DP, Amortized Analysis, and 5 years of solved PYQs.',
    pages: 64,
    price: 49,
    downloads: 142,
    rating: 4.9,
    fileName: 'CS213_DSA_Complete_Pack.pdf',
  },
  {
    id: 'note_seed_2',
    title: 'Engineering Mathematics II — Solved PYQs & Formula Cheat Sheet',
    courseCode: 'MA106',
    department: 'Mathematics',
    semester: 'Sem 2',
    campus: 'IIT Bombay',
    authorName: 'Rohan Deshmukh',
    description: 'One-night revision cheat sheet for Linear Algebra & Differential Equations with solved tutorial sheets.',
    pages: 28,
    price: 0,
    downloads: 318,
    rating: 4.8,
    fileName: 'MA106_Formula_CheatSheet.pdf',
  },
  {
    id: 'note_seed_3',
    title: 'Operating Systems & Kernel Labs — Exam Ready Guide',
    courseCode: 'CS347',
    department: 'Computer Science',
    semester: 'Sem 5',
    campus: 'IIT Bombay',
    authorName: 'Kabir Mehta',
    description: 'Scheduling, deadlocks, virtual memory page tables, xv6 lab walkthroughs, and viva questions.',
    pages: 52,
    price: 79,
    downloads: 87,
    rating: 4.9,
    fileName: 'CS347_OS_Exam_Guide.pdf',
  },
  {
    id: 'note_seed_4',
    title: 'Analog Circuits & Op-Amp Design Problem Bank',
    courseCode: 'EE204',
    department: 'Electrical',
    semester: 'Sem 4',
    campus: 'NIT Trichy',
    authorName: 'Sneha Nair',
    description: 'BJT/MOSFET small-signal shortcuts, Bode plots, and solved past quiz papers.',
    pages: 41,
    price: 39,
    downloads: 64,
    rating: 4.7,
    fileName: 'EE204_Analog_Design.pdf',
  },
];

const STATUS_META = {
  queued: { label: 'In Queue', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  printing: { label: 'Printing Now', cls: 'bg-sky-500/10 text-sky-300 border-sky-500/30' },
  ready: { label: 'Ready for Pickup', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  picked_up: { label: 'Picked Up', cls: 'bg-slate-700/40 text-slate-400 border-slate-700' },
};

const NEXT_STATUS = {
  queued: { status: 'printing', label: 'Start Printing' },
  printing: { status: 'ready', label: 'Mark Ready' },
  ready: { status: 'picked_up', label: 'Verify & Handover' },
};

const state = {
  campus: CAMPUSES[0],
  activeTab: 'print',
  selectedShopId: CAMPUS_SHOPS[0].id,
  colorMode: 'bw',
  doubleSided: true,
  binding: false,
  printFile: null,
  printFileName: '',
  noteFile: null,
  noteFileName: '',
  notePages: 24,
  priceFilter: 'all',
  checkoutNote: null,
  jobs: [],
  notes: [],
  unlockedNoteIds: new Set(JSON.parse(localStorage.getItem('cp_unlocked_notes') || '[]')),
  localBlobs: new Map(),
};

const DEFAULT_API_URL = 'https://pd3gsibor7.execute-api.us-east-1.amazonaws.com';

function getApiUrl() {
  const saved = localStorage.getItem('cp_api_url');
  if (saved !== null && saved.trim() !== '') return saved.trim().replace(/\/+$/, '');
  if (window.location.port === '8000' && window.location.hostname === 'localhost') {
    return 'http://localhost:8000';
  }
  return DEFAULT_API_URL;
}

function formatINR(val) {
  const n = Number(val) || 0;
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

function calculatePrintPrice(pages, copies, colorMode, doubleSided, binding) {
  const p = Math.max(1, Number(pages) || 1);
  const c = Math.max(1, Number(copies) || 1);
  const rate = colorMode === 'color' ? (doubleSided ? 4.5 : 6.0) : (doubleSided ? 1.0 : 1.5);
  const printSubtotal = Math.round(p * c * rate * 100) / 100;
  const bindingFee = binding ? 25 * c : 0;
  const platformFee = 2;
  return {
    rate,
    printSubtotal,
    bindingFee,
    platformFee,
    totalAmount: Math.round((printSubtotal + bindingFee + platformFee) * 100) / 100,
  };
}

async function detectPdfPageCount(file) {
  if (!file || !file.name.toLowerCase().endsWith('.pdf')) return 1;
  try {
    const text = await file.text();
    const matches = text.match(/\/Type\s*\/Page[^s]/g);
    return matches ? Math.max(1, matches.length) : 1;
  } catch {
    return 1;
  }
}

function renderStatusBadge(status) {
  const meta = STATUS_META[status] || STATUS_META.queued;
  return `<span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.cls}">${meta.label}</span>`;
}

function saveLocalStore() {
  localStorage.setItem('cp_jobs', JSON.stringify(state.jobs));
  localStorage.setItem('cp_notes', JSON.stringify(state.notes));
}

async function loadInitialData() {
  const apiUrl = getApiUrl();
  updateAwsBadge(Boolean(apiUrl), apiUrl);

  if (apiUrl) {
    try {
      const [jobsRes, notesRes] = await Promise.all([
        fetch(`${apiUrl}/jobs`),
        fetch(`${apiUrl}/notes`),
      ]);
      if (jobsRes.ok && notesRes.ok) {
        state.jobs = (await jobsRes.json()).jobs || [];
        state.notes = (await notesRes.json()).notes || [];
        renderAll();
        return;
      }
    } catch {
      updateAwsBadge(false, '');
    }
  }

  state.jobs = JSON.parse(localStorage.getItem('cp_jobs') || 'null') || SEED_JOBS;
  state.notes = JSON.parse(localStorage.getItem('cp_notes') || 'null') || SEED_NOTES;
  saveLocalStore();
  renderAll();
}

function updateAwsBadge(connected, apiUrl) {
  const dot = document.getElementById('aws-status-dot');
  const label = document.getElementById('aws-status-label');
  if (connected) {
    dot.className = 'h-2 w-2 rounded-full bg-emerald-400';
    label.textContent = apiUrl.includes('localhost') ? 'Python Local API' : 'AWS Lambda Live';
  } else {
    dot.className = 'h-2 w-2 rounded-full bg-amber-400';
    label.textContent = 'Browser Sandbox';
  }
}

async function uploadFileIfApi(file, folder) {
  const apiUrl = getApiUrl();
  if (!apiUrl || !file) return null;
  try {
    const presign = await fetch(`${apiUrl}/presign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, contentType: file.type || 'application/pdf', folder }),
    });
    if (!presign.ok) return null;
    const { key, uploadUrl } = await presign.json();
    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/pdf' },
      body: file,
    });
    return putRes.ok ? key : null;
  } catch {
    return null;
  }
}

function renderShops() {
  const shops = CAMPUS_SHOPS.filter((s) => s.campus === state.campus);
  if (!shops.some((s) => s.id === state.selectedShopId)) {
    state.selectedShopId = shops[0].id;
  }
  const container = document.getElementById('shop-list');
  container.innerHTML = shops
    .map((shop) => {
      const selected = shop.id === state.selectedShopId;
      return `
        <button type="button" data-shop-id="${shop.id}" class="shop-card rounded-xl border p-3 text-left transition ${
          selected
            ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/50'
            : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
        }">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-medium text-white">${shop.name}</p>
            <span class="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">~${shop.avgWaitMins}m wait</span>
          </div>
          <p class="mt-1 text-xs text-slate-400">📍 ${shop.location}</p>
        </button>
      `;
    })
    .join('');

  container.querySelectorAll('.shop-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedShopId = btn.dataset.shopId;
      renderShops();
    });
  });
}

function updatePricePreview() {
  const pages = Number(document.getElementById('print-pages').value) || 1;
  const copies = Number(document.getElementById('print-copies').value) || 1;
  const p = calculatePrintPrice(pages, copies, state.colorMode, state.doubleSided, state.binding);

  document.getElementById('price-summary-label').textContent =
    `Print (${pages}p × ${copies} ${copies === 1 ? 'copy' : 'copies'} @ ${formatINR(p.rate)}/p)`;
  document.getElementById('price-subtotal').textContent = formatINR(p.printSubtotal);

  const bindingRow = document.getElementById('price-binding-row');
  if (p.bindingFee > 0) {
    bindingRow.classList.remove('hidden');
    bindingRow.classList.add('flex');
    document.getElementById('price-binding').textContent = formatINR(p.bindingFee);
  } else {
    bindingRow.classList.add('hidden');
    bindingRow.classList.remove('flex');
  }
  document.getElementById('price-total').textContent = formatINR(p.totalAmount);
}

function showQrPass(job) {
  document.getElementById('qr-empty-card').classList.add('hidden');
  document.getElementById('qr-active-card').classList.remove('hidden');
  document.getElementById('qr-status-badge').innerHTML = renderStatusBadge(job.status);
  document.getElementById('qr-token-text').textContent = job.token;
  document.getElementById('qr-file-name').textContent = job.fileName;
  document.getElementById('qr-shop-name').textContent = job.shopName;
  document.getElementById('qr-total-amount').textContent = formatINR(job.totalAmount);

  const box = document.getElementById('qr-code-box');
  box.innerHTML = '';
  if (window.QRCode) {
    new window.QRCode(box, {
      text: JSON.stringify({ token: job.token, id: job.id, shop: job.shopId }),
      width: 132,
      height: 132,
    });
  }
}

function renderLiveQueue() {
  const campusJobs = state.jobs.filter((j) => j.campus === state.campus);
  document.getElementById('live-queue-title').textContent = `Live ${state.campus} Print Queue`;
  document.getElementById('live-queue-count').textContent = `${campusJobs.length} orders`;
  const list = document.getElementById('live-queue-list');

  if (!campusJobs.length) {
    list.innerHTML = `<p class="py-6 text-center text-xs text-slate-500">No active print jobs for ${state.campus} yet.</p>`;
    return;
  }

  list.innerHTML = campusJobs
    .map(
      (job) => `
      <div data-job-id="${job.id}" class="queue-item cursor-pointer rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition hover:border-slate-700">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-bold text-white">${job.token}</span>
            <span class="text-xs font-medium text-slate-200">${job.studentName}</span>
          </div>
          ${renderStatusBadge(job.status)}
        </div>
        <p class="mt-1.5 truncate text-xs text-slate-400">📄 ${job.fileName}</p>
        <div class="mt-1 flex justify-between text-[11px] text-slate-500">
          <span>${job.shopName} • ${job.pages}p × ${job.copies}</span>
          <span class="font-medium text-slate-300">${formatINR(job.totalAmount)}</span>
        </div>
      </div>
    `,
    )
    .join('');

  list.querySelectorAll('.queue-item').forEach((el) => {
    el.addEventListener('click', () => {
      const found = state.jobs.find((j) => j.id === el.dataset.jobId);
      if (found) showQrPass(found);
    });
  });
}

function renderNotes() {
  const q = document.getElementById('notes-search').value.trim().toLowerCase();
  const dept = document.getElementById('notes-dept-filter').value;

  const filtered = state.notes.filter((n) => {
    if (dept !== 'All' && n.department !== dept) return false;
    if (state.priceFilter === 'free' && Number(n.price) > 0) return false;
    if (state.priceFilter === 'paid' && Number(n.price) === 0) return false;
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.courseCode.toLowerCase().includes(q) ||
      n.authorName.toLowerCase().includes(q) ||
      n.campus.toLowerCase().includes(q)
    );
  });

  const grid = document.getElementById('notes-grid');
  grid.innerHTML = filtered
    .map((note) => {
      const isFree = Number(note.price) === 0;
      const unlocked = isFree || state.unlockedNoteIds.has(note.id);
      return `
        <div class="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-slate-700">
          <div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-bold text-indigo-300">${note.courseCode}</span>
                <span class="text-xs text-slate-400">${note.semester} • ${note.campus}</span>
              </div>
              <span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isFree ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
              }">
                ${isFree ? 'FREE' : formatINR(note.price)}
              </span>
            </div>
            <h3 class="mt-3 text-base font-semibold text-white">${note.title}</h3>
            <p class="mt-1.5 text-xs leading-relaxed text-slate-400">${note.description}</p>
          </div>

          <div class="mt-4 border-t border-slate-800/80 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>⭐ ${Number(note.rating || 5).toFixed(1)} • 📖 ${note.pages}p • ${note.downloads} downloads</span>
              <span class="text-slate-500">By ${note.authorName}</span>
            </div>
            <button
              type="button"
              data-note-id="${note.id}"
              class="note-action-btn mt-3 w-full rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                unlocked ? 'bg-slate-800 text-emerald-300 hover:bg-slate-700' : 'bg-indigo-600 text-white hover:bg-indigo-500'
              }"
            >
              ${unlocked ? '⬇ Download Verified PDF' : `🔒 Unlock for ${formatINR(note.price)} (Instant PDF)`}
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  grid.querySelectorAll('.note-action-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = state.notes.find((n) => n.id === btn.dataset.noteId);
      if (!note) return;
      const unlocked = Number(note.price) === 0 || state.unlockedNoteIds.has(note.id);
      if (unlocked) {
        void unlockAndDownload(note);
      } else {
        openCheckoutModal(note);
      }
    });
  });
}

async function unlockAndDownload(note) {
  state.unlockedNoteIds.add(note.id);
  localStorage.setItem('cp_unlocked_notes', JSON.stringify([...state.unlockedNoteIds]));

  const apiUrl = getApiUrl();
  let downloadUrl = null;
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/notes/${encodeURIComponent(note.id)}/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sk: note.sk }),
      });
      if (res.ok) {
        const data = await res.json();
        downloadUrl = data.downloadUrl;
        if (data.note) {
          state.notes = state.notes.map((n) => (n.id === note.id ? data.note : n));
        }
      }
    } catch {
      // fallback below
    }
  } else {
    note.downloads = (Number(note.downloads) || 0) + 1;
    saveLocalStore();
  }

  renderAll();

  if (downloadUrl) {
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const blob =
    state.localBlobs.get(note.id) ||
    new Blob(
      [
        `CampusPrint & Notes — Verified Study Pack\n\nCourse: ${note.courseCode} (${note.campus})\nTitle: ${note.title}\nAuthor: ${note.authorName}\n\nSummary:\n${note.description}\n`,
      ],
      { type: 'text/plain;charset=utf-8' },
    );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = state.localBlobs.has(note.id) ? note.fileName : `${note.courseCode}_Study_Pack.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderDashboard() {
  const printFees = state.jobs.reduce((s, j) => s + Number(j.platformFee || 2), 0);
  const printGross = state.jobs.reduce((s, j) => s + Number(j.totalAmount || 0), 0);
  const notesGross = state.notes.reduce((s, n) => s + Number(n.price || 0) * Number(n.downloads || 0), 0);
  const notesCommission = Math.round(notesGross * 0.1 * 100) / 100;
  const shopSaas = CAMPUS_SHOPS.length * 499;
  const totalRevenue = printFees + notesCommission + shopSaas;

  document.getElementById('kpi-grid').innerHTML = `
    <div class="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <p class="text-xs text-slate-400">Print Convenience Fees</p>
      <p class="mt-2 text-2xl font-bold text-white tabular-nums">${formatINR(printFees)}</p>
      <p class="mt-1 text-[11px] text-slate-500">₹2/order across ${state.jobs.length} drops (Gross: ${formatINR(printGross)})</p>
    </div>
    <div class="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <p class="text-xs text-slate-400">Notes Commission (10%)</p>
      <p class="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">${formatINR(notesCommission)}</p>
      <p class="mt-1 text-[11px] text-slate-500">On ${formatINR(notesGross)} creator sales (Creators kept 90%)</p>
    </div>
    <div class="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <p class="text-xs text-slate-400">Shop SaaS MRR</p>
      <p class="mt-2 text-2xl font-bold text-white tabular-nums">${formatINR(shopSaas)}/mo</p>
      <p class="mt-1 text-[11px] text-slate-500">${CAMPUS_SHOPS.length} shops @ ₹499/mo across ${CAMPUSES.length} campuses</p>
    </div>
    <div class="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4">
      <p class="text-xs text-indigo-300">Total Platform Revenue</p>
      <p class="mt-2 text-2xl font-bold text-white tabular-nums">${formatINR(totalRevenue)}</p>
      <p class="mt-1 text-[11px] text-indigo-300/70">Scales linearly to 50+ colleges on AWS Serverless</p>
    </div>
  `;

  document.getElementById('shop-console-title').textContent = `Print Shop Operator Queue — ${state.campus}`;
  const tokenFilter = document.getElementById('token-search').value.trim().toLowerCase();
  const rows = state.jobs.filter((j) => {
    if (j.campus !== state.campus) return false;
    if (!tokenFilter) return true;
    return (
      j.token.toLowerCase().includes(tokenFilter) ||
      j.studentName.toLowerCase().includes(tokenFilter) ||
      j.fileName.toLowerCase().includes(tokenFilter)
    );
  });

  const tbody = document.getElementById('shop-queue-tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-500">No matching print jobs for ${state.campus}.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((job) => {
      const next = NEXT_STATUS[job.status];
      return `
        <tr class="hover:bg-slate-950/40">
          <td class="py-3.5 pr-3 font-bold text-white">${job.token}</td>
          <td class="py-3.5 pr-3">
            <p class="font-medium text-slate-200">${job.studentName}</p>
            <p class="max-w-[220px] truncate text-slate-400">${job.fileName}</p>
          </td>
          <td class="py-3.5 pr-3 text-slate-400">
            <p class="text-slate-300">${job.shopName}</p>
            <p>${job.pages}p × ${job.copies} • ${job.colorMode === 'color' ? 'Color' : 'B&W'} • ${job.doubleSided ? '2-sided' : '1-sided'}${job.binding ? ' • Spiral' : ''}</p>
          </td>
          <td class="py-3.5 pr-3 font-semibold text-emerald-300 tabular-nums">${formatINR(job.totalAmount)}</td>
          <td class="py-3.5 pr-3">${renderStatusBadge(job.status)}</td>
          <td class="py-3.5 text-right">
            ${
              next
                ? `<button type="button" data-advance-id="${job.id}" class="advance-job-btn rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">${next.label} →</button>`
                : `<span class="text-slate-500">Completed</span>`
            }
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.advance-job-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const job = state.jobs.find((j) => j.id === btn.dataset.advanceId);
      const next = job && NEXT_STATUS[job.status];
      if (!job || !next) return;

      const apiUrl = getApiUrl();
      if (apiUrl && job.sk) {
        try {
          const res = await fetch(`${apiUrl}/jobs/${encodeURIComponent(job.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sk: job.sk, status: next.status }),
          });
          if (res.ok) {
            const updated = (await res.json()).job;
            state.jobs = state.jobs.map((j) => (j.id === job.id ? updated : j));
            renderAll();
            return;
          }
        } catch {
          // fall back to local update
        }
      }
      job.status = next.status;
      saveLocalStore();
      renderAll();
    });
  });
}

function openCheckoutModal(note) {
  state.checkoutNote = note;
  const creatorShare = Math.round(note.price * 0.9 * 100) / 100;
  const platformShare = Math.round(note.price * 0.1 * 100) / 100;
  document.getElementById('checkout-summary').innerHTML = `
    <p class="text-xs font-bold text-indigo-300">${note.courseCode} • ${note.pages} pages</p>
    <p class="mt-1 text-sm font-semibold text-white">${note.title}</p>
    <p class="mt-2 text-xs text-slate-400">Author (${note.authorName}) earns <span class="font-semibold text-emerald-300">${formatINR(creatorShare)}</span> • CampusPrint fee: ${formatINR(platformShare)}</p>
  `;
  document.getElementById('confirm-checkout-btn').textContent = `Pay ${formatINR(note.price)} via UPI & Download`;
  const modal = document.getElementById('checkout-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function updateNotePayoutPreview() {
  const price = Math.max(0, Number(document.getElementById('note-price').value) || 0);
  const creator = Math.round(price * 0.9 * 100) / 100;
  const fee = Math.round(price * 0.1 * 100) / 100;
  document.getElementById('note-payout-preview').textContent =
    `Your payout per sale (90%): ${formatINR(creator)} • Platform fee (10%): ${formatINR(fee)}`;
}

function renderAll() {
  document.getElementById('print-campus-subtitle').textContent =
    `Upload your PDF, pick a shop on ${state.campus}, and walk in only when your QR token turns green.`;
  renderShops();
  updatePricePreview();
  renderLiveQueue();
  renderNotes();
  renderDashboard();
}

function setupEventListeners() {
  const campusSelect = document.getElementById('campus-select');
  campusSelect.innerHTML = CAMPUSES.map((c) => `<option value="${c}" class="bg-slate-900">${c}</option>`).join('');
  campusSelect.addEventListener('change', () => {
    state.campus = campusSelect.value;
    renderAll();
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active-tab', 'text-white'));
      btn.classList.add('active-tab');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
      document.getElementById(`tab-${state.activeTab}`).classList.remove('hidden');
    });
  });

  document.getElementById('print-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    state.printFile = file;
    state.printFileName = file.name;
    const pages = await detectPdfPageCount(file);
    document.getElementById('print-pages').value = pages;
    document.getElementById('print-file-label').textContent = file.name;
    document.getElementById('print-file-label').className = 'text-sm font-medium text-emerald-300';
    document.getElementById('print-file-sublabel').textContent = `Detected ${pages} page(s) • Click to replace`;
    updatePricePreview();
  });

  document.getElementById('fill-demo-pdf-btn').addEventListener('click', () => {
    state.printFile = null;
    state.printFileName = 'Lab_Assignment_Final_Submission.pdf';
    document.getElementById('print-pages').value = 18;
    if (!document.getElementById('student-name').value) {
      document.getElementById('student-name').value = 'Sumit';
    }
    document.getElementById('print-file-label').textContent = state.printFileName;
    document.getElementById('print-file-label').className = 'text-sm font-medium text-emerald-300';
    document.getElementById('print-file-sublabel').textContent = 'Demo PDF (18 pages) loaded';
    updatePricePreview();
  });

  ['print-pages', 'print-copies'].forEach((id) =>
    document.getElementById(id).addEventListener('input', updatePricePreview),
  );

  document.getElementById('mode-bw-btn').addEventListener('click', () => {
    state.colorMode = 'bw';
    document.getElementById('mode-bw-btn').className = 'flex-1 rounded-md bg-slate-800 py-1.5 text-xs font-medium text-white shadow';
    document.getElementById('mode-color-btn').className = 'flex-1 rounded-md py-1.5 text-xs font-medium text-slate-400';
    updatePricePreview();
  });

  document.getElementById('mode-color-btn').addEventListener('click', () => {
    state.colorMode = 'color';
    document.getElementById('mode-color-btn').className = 'flex-1 rounded-md bg-indigo-600 py-1.5 text-xs font-medium text-white shadow';
    document.getElementById('mode-bw-btn').className = 'flex-1 rounded-md py-1.5 text-xs font-medium text-slate-400';
    updatePricePreview();
  });

  document.getElementById('double-sided-btn').addEventListener('click', () => {
    state.doubleSided = !state.doubleSided;
    const btn = document.getElementById('double-sided-btn');
    btn.textContent = state.doubleSided ? 'Double-Sided (Eco)' : 'Single-Sided';
    btn.className = state.doubleSided
      ? 'rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition'
      : 'rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-400 transition';
    updatePricePreview();
  });

  document.getElementById('binding-btn').addEventListener('click', () => {
    state.binding = !state.binding;
    const btn = document.getElementById('binding-btn');
    btn.textContent = state.binding ? 'Spiral Binding (+₹25)' : 'No Binding';
    btn.className = state.binding
      ? 'rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 transition'
      : 'rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-400 transition';
    updatePricePreview();
  });

  document.getElementById('print-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('print-error');
    if (!state.printFileName) {
      errEl.textContent = 'Please upload a PDF or click "Fill Demo PDF" first.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');

    const shop = CAMPUS_SHOPS.find((s) => s.id === state.selectedShopId) || CAMPUS_SHOPS[0];
    const pages = Math.max(1, Number(document.getElementById('print-pages').value) || 1);
    const copies = Math.max(1, Number(document.getElementById('print-copies').value) || 1);
    const price = calculatePrintPrice(pages, copies, state.colorMode, state.doubleSided, state.binding);
    const payload = {
      campus: state.campus,
      shopId: shop.id,
      shopName: shop.name,
      studentName: document.getElementById('student-name').value.trim() || 'Campus Student',
      fileName: state.printFileName,
      pages,
      copies,
      colorMode: state.colorMode,
      doubleSided: state.doubleSided,
      binding: state.binding,
    };

    const apiUrl = getApiUrl();
    let created = null;
    if (apiUrl) {
      try {
        const s3Key = await uploadFileIfApi(state.printFile, 'print-jobs');
        const res = await fetch(`${apiUrl}/jobs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, s3Key }),
        });
        if (res.ok) {
          created = (await res.json()).job;
        }
      } catch {
        updateAwsBadge(false, '');
      }
    }
    if (!created) {
      created = {
        ...payload,
        id: `job_${Date.now()}`,
        token: `CP-${Math.floor(1000 + Math.random() * 9000)}`,
        totalAmount: price.totalAmount,
        platformFee: price.platformFee,
        status: 'queued',
      };
    }
    state.jobs.unshift(created);
    saveLocalStore();
    showQrPass(created);
    renderAll();
  });

  document.getElementById('notes-search').addEventListener('input', renderNotes);
  document.getElementById('notes-dept-filter').addEventListener('change', renderNotes);
  document.getElementById('token-search').addEventListener('input', renderDashboard);

  document.querySelectorAll('.price-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.priceFilter = btn.dataset.price;
      document.querySelectorAll('.price-filter-btn').forEach((b) => {
        b.className = 'price-filter-btn rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200';
      });
      btn.className = 'price-filter-btn rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white';
      renderNotes();
    });
  });

  // Publish Modal
  document.getElementById('open-publish-modal-btn').addEventListener('click', () => {
    updateNotePayoutPreview();
    const modal = document.getElementById('publish-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });
  document.getElementById('close-publish-modal').addEventListener('click', () => {
    document.getElementById('publish-modal').classList.add('hidden');
  });
  document.getElementById('note-price').addEventListener('input', updateNotePayoutPreview);
  document.getElementById('note-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    state.noteFile = file;
    state.noteFileName = file.name;
    state.notePages = await detectPdfPageCount(file);
    document.getElementById('note-file-label').textContent = `${file.name} (${state.notePages} pages)`;
  });

  document.getElementById('publish-note-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById('note-title').value.trim(),
      courseCode: document.getElementById('note-course').value.trim().toUpperCase(),
      department: document.getElementById('note-dept').value,
      semester: document.getElementById('note-sem').value.trim() || 'Sem 4',
      campus: state.campus,
      authorName: document.getElementById('note-author').value.trim() || 'Campus Contributor',
      description: document.getElementById('note-desc').value.trim() || 'Verified lecture notes & solved PYQs.',
      pages: state.notePages,
      price: Math.max(0, Number(document.getElementById('note-price').value) || 0),
      fileName: state.noteFileName || `${document.getElementById('note-course').value.trim().toUpperCase()}_Notes.pdf`,
    };

    const apiUrl = getApiUrl();
    let created = null;
    if (apiUrl) {
      try {
        const s3Key = await uploadFileIfApi(state.noteFile, 'notes');
        const res = await fetch(`${apiUrl}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, s3Key }),
        });
        if (res.ok) {
          created = (await res.json()).note;
        }
      } catch {
        updateAwsBadge(false, '');
      }
    }
    if (!created) {
      created = { ...payload, id: `note_${Date.now()}`, downloads: 0, rating: 5.0 };
      if (state.noteFile) state.localBlobs.set(created.id, state.noteFile);
    }
    state.notes.unshift(created);
    state.unlockedNoteIds.add(created.id);
    localStorage.setItem('cp_unlocked_notes', JSON.stringify([...state.unlockedNoteIds]));
    saveLocalStore();
    document.getElementById('publish-modal').classList.add('hidden');
    e.target.reset();
    renderAll();
  });

  // Checkout Modal
  document.getElementById('close-checkout-modal').addEventListener('click', () => {
    document.getElementById('checkout-modal').classList.add('hidden');
  });
  document.getElementById('confirm-checkout-btn').addEventListener('click', async () => {
    if (!state.checkoutNote) return;
    await unlockAndDownload(state.checkoutNote);
    document.getElementById('checkout-modal').classList.add('hidden');
  });

  // AWS Modal
  document.getElementById('aws-status-btn').addEventListener('click', () => {
    document.getElementById('aws-url-input').value = getApiUrl();
    document.getElementById('aws-health-msg').classList.add('hidden');
    const modal = document.getElementById('aws-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });
  document.getElementById('close-aws-modal').addEventListener('click', () => {
    document.getElementById('aws-modal').classList.add('hidden');
  });
  document.getElementById('test-aws-btn').addEventListener('click', async () => {
    const msg = document.getElementById('aws-health-msg');
    const url = document.getElementById('aws-url-input').value.trim().replace(/\/+$/, '');
    msg.classList.remove('hidden');
    if (!url) {
      msg.textContent = 'No URL entered (will run in Browser Sandbox mode).';
      msg.className = 'rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300';
      return;
    }
    try {
      const res = await fetch(`${url}/health`);
      const data = await res.json();
      msg.textContent = `Connected: ${data.service} (${data.runtime})`;
      msg.className = 'rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300';
    } catch (err) {
      msg.textContent = `Connection failed: ${err.message}`;
      msg.className = 'rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300';
    }
  });
  document.getElementById('aws-config-form').addEventListener('submit', (e) => {
    e.preventDefault();
    localStorage.setItem('cp_api_url', document.getElementById('aws-url-input').value.trim());
    document.getElementById('aws-modal').classList.add('hidden');
    void loadInitialData();
  });
}

setupEventListeners();
void loadInitialData();
