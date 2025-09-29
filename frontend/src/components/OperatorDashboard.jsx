import React, { useEffect, useState } from 'react';
import { apiGet, apiPut } from '../utils/api';
import { format } from 'date-fns';

export default function OperatorDashboard({ user }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);
  const bay = user.washingBay;

  useEffect(() => {
    load();
    const iv = setInterval(load, 8000); // refresh
    return () => clearInterval(iv);
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await apiGet('/operator/trips');
      setTrips(res.trips || []);
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  }

  async function markArrival(trip) {
    await apiPut('/operator/trips/' + trip.id, { arrivalAt: new Date().toISOString() });
    await load();
  }

  async function completeTrip(trip, serviceType, price) {
    await apiPut('/operator/trips/' + trip.id, { serviceType, priceCharged: Number(price), completed: true, arrivalAt: trip.arrivalAt || new Date().toISOString() });
    await load();
  }

  return (
    <section>
      <h2>Operator Dashboard — {bay}</h2>
      {loading && <div>Loading...</div>}
      <div className="card-list">
        {trips.length === 0 && <div>No trips for your bay yet.</div>}
        {trips.map(t => (
          <div className="card" key={t.id}>
            <div><b>{t.driverName}</b> — {t.carType} — {t.plate}</div>
            <div>Departed: {format(new Date(t.departureAt), 'yyyy-MM-dd HH:mm')}</div>
            <div>Arrival: {t.arrivalAt ? format(new Date(t.arrivalAt), 'yyyy-MM-dd HH:mm') : '—'}</div>
            <div>
              {!t.arrivalAt && <button className="btn tiny" onClick={() => markArrival(t)}>Mark Arrival</button>}
            </div>
            <OperatorAction t={t} onComplete={completeTrip} />
          </div>
        ))}
      </div>
    </section>
  );
}

function OperatorAction({ t, onComplete }) {
  const [serviceType, setServiceType] = useState(t.serviceType || 'Wash');
  const [price, setPrice] = useState(t.priceCharged || '');
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      await onComplete(t, serviceType, price || 0);
    } finally { setSaving(false); }
  }

  return (
    <div className="op-action">
      <select value={serviceType} onChange={e => setServiceType(e.target.value)}>
        <option>Wash</option>
        <option>Wash &amp; Polish</option>
        <option>Interior Cleaning</option>
      </select>
      <input value={price} onChange={e => setPrice(e.target.value)} placeholder="Price (GHS)" />
      <button className="btn tiny" onClick={submit} disabled={saving}>{saving ? 'Saving...' : 'Save & Complete'}</button>
    </div>
  );
}
