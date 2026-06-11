import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import UangMukaPage from './pages/UangMukaPage';
import AbsensiPage from './pages/AbsensiPage';
import PotonganKantinPage from './pages/PotonganKantinPage';
import FinalJatahCashPage from './pages/FinalJatahCashPage';
import NotaBelanjaPage from './pages/NotaBelanjaPage';
import VariancePage from './pages/VariancePage';
import RekapPage from './pages/RekapPage';
import ExportCenterPage from './pages/ExportCenterPage';
import KonfigurasiPage from './pages/KonfigurasiPage'; // Import Halaman Konfigurasi Baru
import { useGlobalFilter } from './hooks/useGlobalFilter';

export default function App() {
  const [activeTab, setActiveTab] = useState('uang_muka'); 
  const { currentBulan, setCurrentBulan, currentPeriode, setCurrentPeriode } = useGlobalFilter();

  // 1. State Dinamis untuk daftar seluruh Estate (Tersimpan di localStorage)
  const [daftarEstate, setDaftarEstate] = useState(() => {
    const dataLokal = localStorage.getItem('daftar_estate');
    return dataLokal ? JSON.parse(dataLokal) : [
      'Estate A (Nusa Indah)', 
      'Estate B (Sumber Makmur)', 
      'Estate C (Bukit Tinggi)'
    ]; // Nilai default jika local storage kosong
  });

  // 2. State untuk manajemen Multi-Estate yang aktif saat ini
  const [currentEstate, setCurrentEstate] = useState(() => {
    const active = localStorage.getItem('active_estate');
    // Validasi: pastikan estate aktif lama masih ada di dalam daftarEstate terbaru
    const dataLokal = localStorage.getItem('daftar_estate');
    const list = dataLokal ? JSON.parse(dataLokal) : ['Estate A (Nusa Indah)', 'Estate B (Sumber Makmur)', 'Estate C (Bukit Tinggi)'];
    return active && list.includes(active) ? active : list[0];
  });

  // Sinkronisasi otomatis ke localStorage saat ada perubahan Estate Aktif
  useEffect(() => {
    localStorage.setItem('active_estate', currentEstate);
  }, [currentEstate]);

  // Sinkronisasi otomatis ke localStorage saat ada perubahan Daftar List Estate
  useEffect(() => {
    localStorage.setItem('daftar_estate', JSON.stringify(daftarEstate));
  }, [daftarEstate]);

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      currentBulan={currentBulan}
      setCurrentBulan={setCurrentBulan}
      currentPeriode={currentPeriode}
      setCurrentPeriode={setCurrentPeriode}
      currentEstate={currentEstate}
      setCurrentEstate={setCurrentEstate}
      daftarEstate={daftarEstate} // Mengirimkan list estate dinamis ke navbar/sidebar
    >
      {activeTab === 'uang_muka' && (
        <UangMukaPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'absensi' && (
        <AbsensiPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'potongan_kantin' && (
        <PotonganKantinPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {/* Tab Baru: Final Jatah Cash */}
      {activeTab === 'final_jatah' && (
        <FinalJatahCashPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'nota' && (
        <NotaBelanjaPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'variance' && (
        <VariancePage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'rekap' && (
        <RekapPage currentBulan={currentBulan} currentPeriode={currentPeriode} currentEstate={currentEstate} />
      )}

      {activeTab === 'export_center' && (
        <ExportCenterPage currentEstate={currentEstate} />
      )}

      {/* Menampilkan Halaman Konfigurasi Tambah/Hapus Estate */}
      {activeTab === 'konfigurasi' && (
        <KonfigurasiPage 
          daftarEstate={daftarEstate} 
          setDaftarEstate={setDaftarEstate} 
          currentEstate={currentEstate}
          setCurrentEstate={setCurrentEstate}
        />
      )}
    </Layout>
  );
}