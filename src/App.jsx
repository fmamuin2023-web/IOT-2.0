import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';

// Placeholder for other pages
const Placeholder = ({ title }) => (
  <div className="flex justify-center items-center h-full">
    <div className="text-center">
      <h2 className="text-2xl font-bold text-muted mb-4">{title}</h2>
      <p className="text-muted">Halaman ini sedang dalam tahap pengembangan (Tahap v2).</p>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="monitoring" element={<Placeholder title="Monitoring Sensor" />} />
          <Route path="irigasi" element={<Placeholder title="Kontrol Irigasi" />} />
          <Route path="kontrol" element={<Placeholder title="Kontrol Perangkat" />} />
          <Route path="statistik" element={<Placeholder title="Statistik & Laporan" />} />
          <Route path="pengaturan" element={<Placeholder title="Pengaturan Sistem" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
