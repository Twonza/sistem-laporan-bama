import React, { useState } from 'react';
import { Settings, Plus, Trash2, AlertTriangle } from 'lucide-react';

export default function KonfigurasiPage({ daftarEstate, setDaftarEstate, currentEstate, setCurrentEstate }) {
  const [namaBaru, setNamaBaru] = useState('');

  const handleTambah = (e) => {
    e.preventDefault();
    const nama = namaBaru.trim();
    if (!nama) return;
    
    // Cek agar tidak ada nama yang kembar
    if (daftarEstate.includes(nama)) {
      alert('Nama Unit Kebun ini sudah terdaftar!');
      return;
    }

    const daftarBaru = [...daftarEstate, nama];
    setDaftarEstate(daftarBaru);
    localStorage.setItem('daftar_estate', JSON.stringify(daftarBaru));
    setNamaBaru('');
  };

  const handleHapus = (namaHapus) => {
    if (daftarEstate.length === 1) {
      alert('Sistem harus memiliki minimal 1 Unit Kebun. Tidak bisa dihapus semua.');
      return;
    }

    const konfirmasi = window.confirm(
      `PERINGATAN: Apakah Anda yakin ingin menghapus "${namaHapus}"?\n\nJika Unit ini dihapus, data transaksi lama yang menggunakan nama unit ini tidak akan muncul di laporan sampai namanya ditambahkan kembali dengan ejaan yang sama persis.`
    );

    if (konfirmasi) {
      const daftarBaru = daftarEstate.filter(nama => nama !== namaHapus);
      setDaftarEstate(daftarBaru);
      localStorage.setItem('daftar_estate', JSON.stringify(daftarBaru));
      
      // Jika estate yang dihapus sedang aktif dipilih, alihkan ke estate pertama yang tersisa
      if (currentEstate === namaHapus) {
        setCurrentEstate(daftarBaru[0]);
      }
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
          <Settings size={24} />
        </div>
        <div>
          <h2 className="text-lg font-black text-slate-800 uppercase">Konfigurasi Sistem</h2>
          <p className="text-xs font-bold text-slate-400">Kelola Daftar Unit Kebun / Estate Perusahaan</p>
        </div>
      </div>

      {/* Peringatan Konsekuensi Data */}
      <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3">
        <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
        <div className="text-xs text-amber-700 space-y-1">
          <p className="font-bold uppercase">Penting untuk dipahami:</p>
          <p>Jika Anda mengubah/menghapus nama kebun yang sudah memiliki riwayat data (Uang Muka, Nota, dll), data tersebut <b>tidak ikut terhapus</b> namun akan <b>tersembunyi</b> karena aplikasi tidak lagi mengenali nama kebun lamanya. Pastikan Anda mendaftarkan nama yang benar dari awal.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Form Tambah Estate */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Tambah Unit Kebun Baru</h3>
          <form onSubmit={handleTambah} className="space-y-3">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Nama Kebun / Estate</label>
              <input 
                type="text" 
                placeholder="Contoh: Divisi 1 (Suka Maju)"
                value={namaBaru}
                onChange={e => setNamaBaru(e.target.value)}
                className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-700"
              />
            </div>
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 text-xs rounded-xl flex items-center justify-center gap-2 transition">
              <Plus size={16} /> Tambahkan ke Sistem
            </button>
          </form>
        </div>

        {/* Daftar Estate Aktif */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Daftar Unit Kebun Tersimpan</h3>
          <ul className="space-y-2">
            {daftarEstate.map((nama) => (
              <li key={nama} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="text-xs font-bold text-slate-700">{nama}</span>
                <button 
                  onClick={() => handleHapus(nama)}
                  className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition"
                  title="Hapus Kebun"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}