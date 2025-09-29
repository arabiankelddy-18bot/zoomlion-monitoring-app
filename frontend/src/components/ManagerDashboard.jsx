import React, { useEffect, useState } from 'react';
import { apiGet } from '../utils/api';
import { format } from 'date-fns';
import { saveAs } from 'file-saver';

export default function ManagerDashboard() {
  const [summary, setSummary] = useState(null);
  const [trips, setTrips] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [bay, setBay] = useState('');
  const [bays, setBays] = useState([]);

  useEffect(() => {
    loadSummary();
    loadBays();
    loadTrips();
  }, []);

  async function loadSummary() {
    const res = await apiGet('/manager/summary');
    setSummary(res);
  }

  async function loadBays() {
    const res = await apiGet('/washing-bays');
    setBays(res.washingBays || []);
  }

  async function loadTrips() {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (bay) qs.set('washingBay', bay);
    const res = await apiGet('/manager/trips?' + qs.toString());
    setTrips(res.trips || []);
  }

  function exportCSV() {
    const header = ['id','driverName','carType','plate','washingBay','departureAt','arrivalAt','serviceType','priceCharged','completed'];
    const lines = [header.join(',')].concat(trips.map(t => [
      t.id, t.driverName, t.carType, t.plate, t.washingBay, t.departureAt, t.arrivalAt, (t.serviceType||''), (t.priceCharged||''), t.completed
    ].map(s => `"${String(s).replace(/"/g,'""')}"`).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'trips.csv');
  }

  return (
    <section>
      <h2>Manager Dashboard</h2>
      <div className="cards">
        <div className="card small">
          <div>Total Trips</div>
          <div className="big">{summary?.totalTrips ?? '—'}</div>
        </div>
        <div className="card small">
          <div>Completed</div>
          <div className="big">{summary?.completedTrips ?? '—'}</div>
        </div>
        <div className="card small">
          <div>Total Revenue (GHS)</div>
          <div className="big">{summary?.revenue ?? 0}</div>
        </div>
      </div>

      <div className="filters">
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        <select value={bay} onChange={e => setBay(e.target.value)}>
          <option value="">All bays</option>
          {bays.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <button className="btn small" onClick={loadTrips}>Filter</button>
        <button className="btn small" onClick={exportCSV}>Export CSV</button>
      </div>

      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Driver</th><th>Plate</th><th>Bay</th><th>Depart</th><th>Arrive</th><th>Service</th><th>Price</th><th>Done</th>
            </tr>
          </thead>
          <tbody>
            {trips.map(t => (
              <tr key={t.id}>
                <td>{t.driverName}</td>
                <td>{t.plate}</td>
                <td>{t.washingBay}</td>
                <td>{format(new Date(t.departureAt), 'yyyy-MM-dd HH:mm')}</td>
                <td>{t.arrivalAt ? format(new Date(t.arrivalAt), 'yyyy-MM-dd HH:mm') : '—'}</td>
                <td>{t.serviceType || '—'}</td>
                <td>{t.priceCharged ?? '—'}</td>
                <td>{t.completed ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
