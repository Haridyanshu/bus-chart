// Bus configuration settings. The 61-seater remains the default.
const CONFIG_KEY = 'busConfig';
const SEAT_DATA_KEYS = {
  61: 'seatData',      // Existing storage key, kept so current 61-seat bookings are preserved.
  66: 'seatData_66'    // Separate storage so 61-seat and 66-seat bookings never conflict.
};

const BUS_CONFIGS = {
  61: { totalSeats: 61, label: '61-Seater Bus' },
  66: { totalSeats: 66, label: '66-Seater Bus' }
};

function getActiveConfig() {
  const stored = parseInt(localStorage.getItem(CONFIG_KEY), 10);
  return BUS_CONFIGS[stored] ? stored : 61;
}

function loadSeatData(config) {
  try {
    const parsed = JSON.parse(localStorage.getItem(SEAT_DATA_KEYS[config]) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

let busConfig = getActiveConfig();
let seatData = loadSeatData(busConfig);
let selectedSeats = new Set();

const bus = document.getElementById('bus-seats');
const bookedCountEl = document.getElementById('booked-count');
const recordBody = document.getElementById('record-body');
const configSelect = document.getElementById('bus-config-select');
const activeConfigLabel = document.getElementById('active-config-label');
const seatElements = new Map();

function updateBookedCount() {
  bookedCountEl.innerText = Object.keys(seatData).length;
  updateRecordTable();
}

function saveData() {
  localStorage.setItem(SEAT_DATA_KEYS[busConfig], JSON.stringify(seatData));
}

function createSeat(num) {
  const seat = document.createElement('div');
  seat.classList.add('seat');
  seat.innerText = num;
  seat.dataset.seat = String(num);

  const key = num.toString();
  if (seatData[key]) {
    seat.classList.add('booked');
    seat.title = `Booked by: ${seatData[key]}`;
  }

  seat.addEventListener('click', () => {
    seat.classList.toggle('selected');
    selectedSeats.has(num) ? selectedSeats.delete(num) : selectedSeats.add(num);
  });

  seatElements.set(num, seat);
  return seat;
}

function bookSelected() {
  if (selectedSeats.size === 0) return alert("No seats selected.");
  const name = prompt("Enter passenger name for selected seats:");
  if (!name || name.trim() === '') return;

  selectedSeats.forEach(num => {
    const seat = seatElements.get(num);
    if (!seat) return;
    seat.classList.add('booked');
    seat.classList.remove('selected');
    seatData[num] = name.trim();
    seat.title = `Booked by: ${name.trim()}`;
  });

  selectedSeats.clear();
  saveData();
  updateBookedCount();
}

function unbookAll() {
  if (confirm("Unbook all seats?")) {
    seatData = {};
    selectedSeats.clear();
    saveData();
    location.reload();
  }
}

function unbookSelected() {
  if (selectedSeats.size === 0) {
    alert("No seats selected.");
    return;
  }

  if (confirm(`Unbook selected seats: ${[...selectedSeats].join(', ')}?`)) {
    selectedSeats.forEach(num => {
      delete seatData[num];
    });
    selectedSeats.clear();
    saveData();
    location.reload();
  }
}

function updateRecordTable() {
  const grouped = {};
  for (let seat in seatData) {
    const name = seatData[seat];
    if (!grouped[name]) grouped[name] = [];
    grouped[name].push(seat);
  }

  recordBody.innerHTML = '';
  for (let name in grouped) {
    const row = document.createElement('tr');
    const nameTd = document.createElement('td');
    const seatTd = document.createElement('td');
    nameTd.textContent = name;
    seatTd.textContent = grouped[name].sort((a, b) => a - b).join(', ');
    row.appendChild(nameTd);
    row.appendChild(seatTd);
    recordBody.appendChild(row);
  }
}

function filterTable() {
  const value = document.getElementById("search").value.toLowerCase();
  const rows = recordBody.getElementsByTagName("tr");
  for (let row of rows) {
    const nameCell = row.getElementsByTagName("td")[0];
    row.style.display = nameCell.textContent.toLowerCase().includes(value) ? "" : "none";
  }
}

// Layout creation. The same configuration-driven layout is used for both buses:
// rows of 5 seats (2 + aisle + 3) followed by a 6-seat back row.
function buildLayout(config) {
  const totalSeats = BUS_CONFIGS[config].totalSeats;

  bus.innerHTML = '';
  seatElements.clear();
  selectedSeats.clear();

  let seatNumber = 1;
  for (let row = 0; row < Math.ceil((totalSeats - 6) / 5); row++) {
    const rowDiv = document.createElement('div');
    rowDiv.classList.add('row');

    for (let i = 0; i < 2 && seatNumber <= totalSeats - 6; i++) {
      rowDiv.appendChild(createSeat(seatNumber++));
    }

    rowDiv.appendChild(document.createElement('div')).classList.add('aisle');

    for (let i = 0; i < 3 && seatNumber <= totalSeats - 6; i++) {
      rowDiv.appendChild(createSeat(seatNumber++));
    }

    bus.appendChild(rowDiv);
  }

  // Last row of 6 seats
  const lastRow = document.createElement('div');
  lastRow.classList.add('row');
  for (; seatNumber <= totalSeats; seatNumber++) {
    lastRow.appendChild(createSeat(seatNumber));
  }
  bus.appendChild(lastRow);
}

function updateConfigUI() {
  if (activeConfigLabel) {
    activeConfigLabel.textContent = `${BUS_CONFIGS[busConfig].label} (${BUS_CONFIGS[busConfig].totalSeats} seats)`;
  }
  if (configSelect) {
    configSelect.value = String(busConfig);
  }
}

function applyBusConfig() {
  const newConfig = parseInt(configSelect.value, 10);
  if (!BUS_CONFIGS[newConfig]) return;

  if (newConfig === busConfig) {
    updateConfigUI();
    return;
  }

  // Each configuration keeps its own bookings, so switching never deletes data.
  const nextData = loadSeatData(newConfig);
  const currentBooked = Object.keys(seatData).length;
  const nextBooked = Object.keys(nextData).length;

  let message = `Switch to the ${BUS_CONFIGS[newConfig].label}?`;
  if (currentBooked > 0) {
    message += `\n\nYour current ${BUS_CONFIGS[busConfig].label} bookings (${currentBooked} seat${currentBooked === 1 ? '' : 's'}) will be kept and will reappear when you switch back.`;
  }
  if (nextBooked > 0) {
    message += `\n\nThis configuration already has ${nextBooked} booked seat${nextBooked === 1 ? '' : 's'}.`;
  }

  if (!confirm(message)) {
    configSelect.value = String(busConfig);
    return;
  }

  busConfig = newConfig;
  localStorage.setItem(CONFIG_KEY, String(newConfig));
  seatData = nextData;
  buildLayout(newConfig);
  updateConfigUI();
  updateBookedCount();
}

buildLayout(busConfig);
updateConfigUI();
updateBookedCount();

function downloadCSV() {
  const grouped = {};
  for (let seat in seatData) {
    const name = seatData[seat];
    if (!grouped[name]) grouped[name] = [];
    grouped[name].push(seat);
  }

  let csv = 'Passenger Name,Seats\n';
  for (let name in grouped) {
    csv += `${name},"${grouped[name].sort((a,b)=>a-b).join(', ')}"\n`;
  }

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bus_seat_records.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
