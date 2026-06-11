import React from 'react';
import { Wallet, Users, UtensilsCrossed, CheckCircle2, ShoppingCart, BarChart3, FileText, FileSpreadsheet, TreePine, Settings } from 'lucide-react';

export default function Layout({
  children,
  activeTab,
  setActiveTab,
  currentBulan,
  setCurrentBulan,
  currentPeriode,
  setCurrentPeriode,
  currentEstate,
  setCurrentEstate,
  daftarEstate
}) {

  // Daftar menu navigasi aplikasi terupdate (Ditambahkan Final Jatah Cash)
  const menuItems = [
    { id: 'uang_muka', label: 'Uang Muka', icon: Wallet },
    { id: 'absensi', label: 'Absensi / Gaji', icon: Users },
    { id: 'potongan_kantin', label: 'Potongan Kantin', icon: UtensilsCrossed },
    { id: 'final_jatah', label: 'Final Jatah Cash', icon: CheckCircle2 }, // Menu Baru
    { id: 'nota', label: 'Nota Belanja', icon: ShoppingCart },
    { id: 'variance', label: 'Analisis Varians', icon: BarChart3 },
    { id: 'rekap', label: 'Rekap Akhir', icon: FileText },
    { id: 'export_center', label: 'Pusat Ekspor Excel', icon: FileSpreadsheet },
    { id: 'konfigurasi', label: 'Konfigurasi Sistem', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      
      {/* SIDEBAR NAVIGASI */}
      <aside className="w-full md:w-64 bg-slate-900 text-white p-4 flex flex-col gap-5 shadow-xl non-printable">
        <div>
          <h1 className="text-lg font-black tracking-wider uppercase bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            LAPORAN BAMA
          </h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Sistem Kas Per Kebun</p>
        </div>

        {/* CONTROLLER UTAMA SELECTOR KEBUN AKTIF */}
        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 space-y-1.5">
          <label className="text-[9px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
            <TreePine size={12} /> Unit Kebun Aktif:
          </label>
          <select
            value={currentEstate}
            onChange={(e) => setCurrentEstate(e.target.value)}
            className="w-full bg-slate-900 text-white font-bold text-xs p-2 rounded-lg border border-slate-700 outline-none cursor-pointer focus:border-emerald-400 transition"
          >
            {daftarEstate.map((est) => (
              <option key={est} value={est}>{est}</option>
            ))}
          </select>
        </div>

        {/* MENU LINK */}
        <nav className="flex flex-row md:flex-col flex-wrap gap-1">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition w-auto md:w-full ${
                  isSelected 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <IconComponent size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* KONTEN UTAMA */}
      <main className="flex-1 p-6 space-y-6 overflow-x-hidden">
        
        {/* BARIS BAR FILTER GLOBAL */}
        {/* Halaman yang menggunakan filter utama dikecualikan di sini agar filter konsisten */}
        {activeTab !== 'export_center' && activeTab !== 'konfigurasi' ? (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center justify-between non-printable">
            <div className="text-xs font-bold text-slate-500">
              Wilayah Kerja: <span className="text-emerald-600 font-black uppercase">{currentEstate}</span> | Filter Periode: <span className="text-slate-800 underline font-black">{currentBulan} ({currentPeriode})</span>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Filter Bulan */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase text-slate-400">Bulan:</span>
                <input
                  type="month"
                  value={currentBulan}
                  onChange={(e) => setCurrentBulan(e.target.value)}
                  className="border rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Filter Periode */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase text-slate-400">Periode:</span>
                <select
                  value={currentPeriode}
                  onChange={(e) => setCurrentPeriode(e.target.value)}
                  className="border rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Periode 1">Periode 1</option>
                  <option value="Periode 2">Periode 2</option>
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-right text-[11px] font-bold text-slate-400 italic non-printable">
            {activeTab === 'export_center' 
              ? '*Menggunakan konfigurasi kontrol filter internal halaman ekspor untuk seluruh kebun.'
              : '*Halaman pengelolaan data sistem utama.'}
          </div>
        )}

        {/* CONTAINER HALAMAN KONTEN YANG SEDANG DIRENDER */}
        <div className="animate-fadeIn">
          {children}
        </div>
      </main>

    </div>
  );
}