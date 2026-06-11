import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Users, Edit2, X, Download, Upload } from 'lucide-react';
import { formatIDR } from '../utils/formatter';
import * as XLSX from 'xlsx';

export default function AbsensiPage({ currentBulan, currentPeriode, currentEstate }) {
  // 1. Ambil data awal dari localStorage + Migrasi otomatis untuk data lama
  const [absensiList, setAbsensiList] = useState(() => {
    const dataLokal = localStorage.getItem('absensi_data');
    if (dataLokal) {
      const parsedData = JSON.parse(dataLokal);
      
      // MIGRATION: Jika ditemukan data lama tanpa properti estate, 
      // otomatis dialihkan ke 'Rahayu Estate' agar tidak hilang dari sistem.
      return parsedData.map(item => {
        if (!item.estate) {
          return { ...item, estate: 'Rahayu Estate' };
        }
        return item;
      });
    }
    return [];
  });

  // State Form Input Lokal
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('Staff');
  const [pembayaran, setPembayaran] = useState('Kantin');
  const [tarif, setTarif] = useState(25000);
  const [hk, setHk] = useState(0);
  const [jumlahOrang, setJumlahOrang] = useState(1);
  const [editingId, setEditingId] = useState(null);

  // 2. Efek Otomatis: Setiap ada perubahan data pada absensiList, simpan ke localStorage
  useEffect(() => {
    localStorage.setItem('absensi_data', JSON.stringify(absensiList));
  }, [absensiList]);

  const hitungTotalBaris = (t, h, j) => Number(t) * Number(h) * Number(j);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Cari data estate asal jika sedang dalam mode edit, atau gunakan currentEstate jika data baru
    const estateAsal = editingId 
      ? (absensiList.find(item => item.id === editingId)?.estate || currentEstate)
      : currentEstate;

    const dataAbsensi = {
      id: editingId || Date.now(),
      bulan: currentBulan,
      periode: currentPeriode,
      estate: estateAsal, // Mengamankan jatah record per estate
      nama,
      jabatan,
      pembayaran,
      tarif: Number(tarif),
      hk: Number(hk),
      jumlahOrang: Number(jumlahOrang),
      total: hitungTotalBaris(tarif, hk, jumlahOrang)
    };

    if (editingId) {
      setAbsensiList(absensiList.map(item => item.id === editingId ? dataAbsensi : item));
      setEditingId(null);
    } else {
      setAbsensiList([...absensiList, dataAbsensi]);
    }

    setNama('');
    setHk(0);
    setJumlahOrang(1);
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setNama(item.nama);
    setJabatan(item.jabatan);
    setPembayaran(item.pembayaran);
    setTarif(item.tarif);
    setHk(item.hk);
    setJumlahOrang(item.jumlahOrang);
  };

  const handleDelete = (id) => {
    if (confirm('Hapus data absensi karyawan ini?')) {
      setAbsensiList(absensiList.filter(item => item.id !== id));
    }
  };

  // ================= FITUR EXCEL =================
  
  // Fungsi 1: Unduh Template Excel Kosong (Ditambahkan identitas estate pada nama file)
  const unduhTemplate = () => {
    const headers = [["Nama Karyawan", "Jabatan", "Metode Pembayaran", "Tarif Harian", "Hari Kerja", "Jumlah Orang"]];
    const contohData = [["Budi Santoso", "Staff", "Kantin", 25000, 20, 1]]; // Baris petunjuk bagi pengguna
    
    const ws = XLSX.utils.aoa_to_sheet([...headers, ...contohData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Absensi");
    XLSX.writeFile(wb, `Template_Absensi_${currentEstate.replace(/[^a-z0-9]/gi, '_')}_${currentPeriode}.xlsx`);
  };

  // Fungsi 2: Import dari Excel yang diisi Pengguna
  const handleImportExcel = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const dataJson = XLSX.utils.sheet_to_json(ws);

      // Konversi data excel mentah ke format skema aplikasi kita
      const hasilImport = dataJson.map((row, index) => {
        const t = Number(row["Tarif Harian"]) || 25000;
        const h = Number(row["Hari Kerja"]) || 0;
        const j = Number(row["Jumlah Orang"]) || 1;
        
        return {
          id: Date.now() + index, // Trigger ID unik
          bulan: currentBulan,
          periode: currentPeriode,
          estate: currentEstate, // Data otomatis dikunci masuk ke estate aktif saat di-upload
          nama: row["Nama Karyawan"] || "Tanpa Nama",
          jabatan: row["Jabatan"] || "Staff",
          pembayaran: row["Metode Pembayaran"] || "Kantin",
          tarif: t,
          hk: h,
          jumlahOrang: j,
          total: t * h * j
        };
      });

      setAbsensiList([...absensiList, ...hasilImport]);
      alert(`Berhasil mengimport ${hasilImport.length} data karyawan ke ${currentEstate}!`);
    };
    reader.readAsBinaryString(file);
    e.target.value = null; // Reset input file
  };

  // FILTER: Hanya menampilkan data yang cocok dengan Bulan, Periode, DAN Estate aktif
  const dataTerfilter = absensiList.filter(
    item => item.bulan === currentBulan && item.periode === currentPeriode && item.estate === currentEstate
  );

  // Akumulasi kalkulasi nominal bawah terfilter
  const grandTotalKantin = dataTerfilter.filter(i => i.pembayaran === 'Kantin').reduce((sum, i) => sum + i.total, 0);
  const grandTotalCash = dataTerfilter.filter(i => i.pembayaran === 'Cash').reduce((sum, i) => sum + i.total, 0);
  const grandTotalSemua = dataTerfilter.reduce((sum, i) => sum + i.total, 0);

  return (
    <div className="space-y-6">
      {/* KARTU RINGKASAN KEUANGAN */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Jatah Kantin</p>
            <h3 className="text-2xl font-black text-amber-600 mt-1">{formatIDR(grandTotalKantin)}</h3>
          </div>
          <span className="text-[9px] font-bold text-slate-400 mt-2 block bg-slate-50 px-1.5 py-0.5 rounded w-max">{currentEstate}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Jatah Cash</p>
            <h3 className="text-2xl font-black text-emerald-600 mt-1">{formatIDR(grandTotalCash)}</h3>
          </div>
          <span className="text-[9px] font-bold text-slate-400 mt-2 block bg-slate-50 px-1.5 py-0.5 rounded w-max">{currentEstate}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-50 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-blue-500 uppercase">Grand Total Konsumsi</p>
            <h3 className="text-2xl font-black text-blue-700 mt-1">{formatIDR(grandTotalSemua)}</h3>
          </div>
          <span className="text-[9px] font-bold text-blue-400 mt-2 block bg-blue-100/60 px-1.5 py-0.5 rounded w-max">{currentEstate}</span>
        </div>
      </div>

      {/* TOMBOL AKSI ALAT EXCEL */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm justify-between">
        <div className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <span>Manajemen Data Eksternal via Excel:</span>
          <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-bold uppercase">{currentEstate}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={unduhTemplate} className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition">
            <Download size={14} /> Unduh Template
          </button>
          <label className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 transition cursor-pointer">
            <Upload size={14} /> Upload Data Excel
            <input type="file" accept=".xlsx, .xls" onChange={handleImportExcel} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* FORM INPUT */}
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 lg:col-span-1 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-800 border-b pb-3">
            <Users className="text-blue-600" size={20} />
            <h3>{editingId ? 'Edit Jatah Makan' : 'Input Jatah Makan'}</h3>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Nama Karyawan / Grup</label>
            <input type="text" placeholder="Nama Karyawan" value={nama} onChange={e => setNama(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500" required />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Jabatan</label>
              <select value={jabatan} onChange={e => setJabatan(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500">
                <option value="Staff">Staff</option>
                <option value="Supervisor">Supervisor</option>
                <option value="Tukang Harian">Tukang Harian</option>
                <option value="Sub-cond">Sub-cond</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Metode</label>
              <select value={pembayaran} onChange={e => setPembayaran(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500">
                <option value="Kantin">Kantin</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Tarif (Rp)</label>
              <input type="number" value={tarif} onChange={e => setTarif(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 text-right outline-none" required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">HK (Hari)</label>
              <input type="number" value={hk} onChange={e => setHk(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 text-center outline-none" required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Jml Orang</label>
              <input type="number" value={jumlahOrang} onChange={e => setJumlahOrang(e.target.value)} className="w-full border rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 text-center outline-none" required />
            </div>
          </div>

          <div className="border-t pt-4 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-400">Subtotal:<span className="block text-sm font-black text-slate-700">{formatIDR(hitungTotalBaris(tarif, hk, jumlahOrang))}</span></div>
            <div className="flex gap-2">
              {editingId && <button type="button" onClick={() => { setEditingId(null); setNama(''); }} className="p-2 text-slate-400 hover:text-slate-600 border rounded-xl"><X size={14}/></button>}
              <button type="submit" className="bg-blue-600 text-white font-bold px-4 py-2 text-xs rounded-xl flex items-center gap-1.5 hover:bg-blue-700 transition">
                <Save size={14}/> {editingId ? 'Simpan' : 'Tambah'}
              </button>
            </div>
          </div>
        </form>

        {/* TABEL REAL ABSENSI */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 lg:col-span-3">
          <div className="text-right text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wide">
            Menampilkan data untuk: <span className="text-blue-600 font-black">{currentEstate}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] font-bold text-slate-400 uppercase border-b">
                <tr>
                  <th className="py-2">Nama Karyawan</th>
                  <th className="py-2">Jabatan</th>
                  <th className="py-2 text-center">Metode</th>
                  <th className="py-2 text-right">Tarif</th>
                  <th className="py-2 text-center">HK</th>
                  <th className="py-2 text-center">Jml Orang</th>
                  <th className="py-2 text-right">Total Tagihan</th>
                  <th className="py-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {dataTerfilter.length === 0 ? (
                  <tr><td colSpan="8" className="py-12 text-center text-slate-400 italic">Belum ada data jatah makan untuk {currentEstate} di periode ini.</td></tr>
                ) : (
                  dataTerfilter.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 font-semibold text-slate-800">{item.nama}</td>
                      <td className="py-3 text-xs"><span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">{item.jabatan}</span></td>
                      <td className="py-3 text-center text-xs">
                        <span className={`px-2 py-0.5 rounded-md font-bold ${item.pembayaran === 'Kantin' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                          {item.pembayaran}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs">{formatIDR(item.tarif)}</td>
                      <td className="py-3 text-center font-medium">{item.hk} hari</td>
                      <td className="py-3 text-center">{item.jumlahOrang} orang</td>
                      <td className="py-3 text-right font-bold text-slate-800">{formatIDR(item.total)}</td>
                      <td className="py-3 flex justify-center gap-1">
                        <button onClick={() => handleStartEdit(item)} className="text-slate-400 hover:text-amber-600 p-1 rounded hover:bg-slate-100"><Edit2 size={13}/></button>
                        <button onClick={() => handleDelete(item.id)} className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100"><Trash2 size={13}/></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}