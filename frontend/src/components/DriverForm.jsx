import React, { useState } from 'react';
import { apiPost } from '../utils/api';

export default function DriverForm({ bays = [] }) {
  const [driverName, setDriverName] = useState('');
  const [carType, setCarType] = useState('Saloon');
  const [plate, setPlate] = useState('');
  const [washingBay, setWashingBay] = useState(bays[0] || '');
  const [msg, setMsg] = useState('');

  async function submit(e) {
    e && e.preventDefault();
    setMsg('');
    try {
      const res = await apiPost('/trips', { driverName, carType, plate, washingBay });
      setMsg('Trip submitted. Safe drive!');
      setDriverName(''); setPlate(''); setCarType('Saloon');
      // keep washingBay
    } catch (err) {
      setMsg('Error: ' + err.message);
    }
  }

  return (
    <form className="driver-form" onSubmit={submit}>
      <input value={driverName} onChange={e => setDriverName(e.target.value)} placeholder="Driver name" required />
      <input value={plate} onChange={e => setPlate(e.target.value)} placeholder="Number plate" required />
      <select value={carType} onChange={e => setCarType(e.target.value)}>
        <option>Saloon</option>
        <option>SUV</option>
        <option>Truck</option>
        <option>Van</option>
      </select>
      <select value={washingBay} onChange={e => setWashingBay(e.target.value)} required>
        <option value="">Select washing bay</option>
        {bays.map(b => <option key={b} value={b}>{b}</option>)}
      </select>
      <button className="btn small" type="submit">Send Trip</button>
      {msg && <div className="small-msg">{msg}</div>}
    </form>
  );
}
