const totalSeats = 61;
const seatsPerRow = 5;
const bus = document.getElementById('bus-seats');
const bookedCountEl = document.getElementById('booked-count');
const recordBody = document.getElementById('record-body');

let seatData = JSON.parse(localStorage.getItem('seatData')) || {};
let selectedSeats = new Set();

function updateBookedCount() {
  bookedCountEl.innerText = Object.keys(seatData).length;
  updateRecordTable();
}

function saveData() {
  localStorage.setItem('seatData', JSON.stringify(seatData));
}

function createSeat(num) {
  const seat = document.createElement('div');
  seat.classList.add('seat');
  seat.innerText = num;

  const key = num.toString();
  if (seatData[key]) {
    seat.classList.add('booked');
    seat.title = `Booked by: ${seatData[key]}`;
  }

  seat.addEventListener('click', () => {
    if (seat.classList.contains('booked')) {
      seat.classList.toggle('selected');
      selectedSeats.has(num) ? selectedSeats.delete(num) : selectedSeats.add(num);
    } else {
      seat.classList.toggle('selected');
      selectedSeats.has(num) ? selectedSeats.delete(num) : selectedSeats.add(num);
    }
  });

  return seat;
}

function bookSelected() {
  if (selectedSeats.size === 0) return alert("No seats selected.");
  const name = prompt("Enter passenger name for selected seats:");
  if (!name || name.trim() === '') return;

  selectedSeats.forEach(num => {
    const seat = [...document.querySelectorAll('.seat')].find(s => s.innerText == num);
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

// Layout creation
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

