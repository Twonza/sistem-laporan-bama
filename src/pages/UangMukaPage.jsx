import React, { useState, useEffect } from 'react';
import { Wallet, Trash2, Edit2, ClipboardList, Save, X } from 'lucide-react';
import { formatIDR, getSystemDate } from '../utils/formatter';

export default function UangMukaPage({ currentBulan, currentPeriode, currentEstate }) {
  // Ambil data uang muka dari localStorage + Migrasi otomatis untuk data lama
  const [umList, setUmList] = useState(() => {
    const dataLokal = localStorage.getItem('uang_muka_list');
    if (dataLokal) {
      const parsedData = JSON.parse(dataLokal);
      
      // MIGRASI DATA LAMA: Jika ada data sebelum konfigurasi estate dibuat (estate masih kosong/undefined),
      // kita otomatis masukkan data tersebut ke 'Rahayu Estate' agar tidak hilang dari layar.
      return parsedData.map(item => {
        if (!item.estate) {
          return { ...item, estate: 'Rahayu Estate' }; 
        }
        return item;
      });
    }
    return [];
  });

  // State Form
  const [tanggal, setTanggal] = useState(getSystemDate());
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // State Tambahan untuk Fitur Update (Edit Mode)
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Simpan otomatis ke localStorage setiap ada perubahan data
  useEffect(() => {
    localStorage.setItem('uang_muka_list', JSON.stringify(umList));
  }, [umList]);

  // Handler Masuk Ke Mode Edit (Menarik data ke Form)
  const handleEdit = (item) => {
    setIsEditing(true);
    setEditingId(item.id);
    setTanggal(item.tanggal);
    setNominal(item.nominal);
    setKeterangan(item.keterangan);
  };

  // Handler Membatalkan Mode Edit
  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingId(null);
    setTanggal(getSystemDate());
    setNominal('');
    setKeterangan('');
  };

  // Handler Simpan & Perbarui Data (Create & Update)
  const handleSubmit = (e) => {
    e.preventDefault();
    if (Number(nominal) <= 0) return alert('Nominal harus lebih dari 0');

    if (isEditing) {
      // PROSES UPDATE (Mengubah data yang sudah ada)
      setUmList(umList.map(item => 
        item.id === editingId 
          ? { 
              ...item, 
              tanggal, 
              nominal: Number(nominal), 
              keterangan: keterangan.trim() || 'Drop Dana Operasional' 
            }
          : item
      ));
      handleCancelEdit(); // Reset form kembali bersih
    } else {
      // PROSES CREATE (Membuat data baru)
      const dataBaru = {
        id: Date.now(),
        bulan: currentBulan,
        periode: currentPeriode,
        estate: currentEstate, // Menyimpan data spesifik sesuai kebun yang sedang aktif terpilih
        tanggal,
        nominal: Number(nominal),
        keterangan: keterangan.trim() || 'Drop Dana Operasional'
      };

      setUmList([...umList, dataBaru]);
      setNominal('');
      setKeterangan('');
    }
  };

  // Handler Hapus Data (Delete)
  const handleDelete = (id) => {
    if (editingId === id) {
      handleCancelEdit();
    }
    if (window.confirm('Hapus catatan uang muka ini?')) {
      setUmList(umList.filter(item => item.id !== id));
    }
  };

  // FILTER: Hanya menampilkan data yang cocok dengan Bulan, Periode, DAN Estate yang aktif
  const umTerfilter = umList.filter(i => 
    i.bulan === currentBulan && 
    i.periode === currentPeriode && 
    i.estate === currentEstate
  );
  
  // Total akumulasi uang muka di periode dan estate aktif
  const totalUangMuka = umTerfilter.reduce((sum, item) => sum + item.nominal, 0);

  return (
    <div className="space-y-6">
      {/* CARD TOTAL HIGHLIGHT */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm max-w-sm flex flex-col gap-1">
        <p className="text-xs font-bold text-slate-400 uppercase">Total Uang Muka Diterima</p>
        <p className="text-[10px] font-black text-emerald-600 uppercase bg-emerald-50 w-max px-2 py-0.5 rounded tracking-wider">
          {currentEstate}
        </p>
        <h3 className="text-2xl font-black text-emerald-600 mt-1">{formatIDR(totalUangMuka)}</h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* FORM INPUT / UPDATE UANG MUKA */}
        <form onSubmit={handleSubmit} className={`bg-white p-6 rounded-2xl shadow-sm border transition-all duration-300 space-y-4 ${isEditing ? 'border-amber-400 bg-amber-50/10' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <Wallet className={isEditing ? 'text-amber-500' : 'text-emerald-600'} size={20} />
              <h3>{isEditing ? 'Perbarui Uang Muka' : 'Pencatatan Uang Muka'}</h3>
            </div>
            {isEditing && (
              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md font-bold uppercase">
                Mode Edit
              </span>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Tanggal Terima</label>
            <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-700" required />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Nominal Dana (Rp)</label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-400">Rp</span>
              <input type="number" placeholder="0" value={nominal} onChange={e => setNominal(e.target.value)} className="w-full border rounded-xl pl-9 pr-3 py-2 text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500" required />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Keterangan / Sumber Dana</label>
            <input type="text" placeholder="Contoh: Drop dari HO / Bank BCA" value={keterangan} onChange={e => setKeterangan(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-700" required />
          </div>

          <div className="flex gap-2 pt-2">
            {isEditing && (
              <button type="button" onClick={handleCancelEdit} className="w-1/3 bg-slate-200 text-slate-700 font-bold py-2.5 text-xs rounded-xl flex items-center justify-center gap-1 hover:bg-slate-300 transition">
                <X size={14}/> Batal
              </button>
            )}
            <button type="submit" className={`grow text-white font-bold py-2.5 text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition ${isEditing ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
              <Save size={14}/> {isEditing ? 'Perbarui Data' : 'Simpan Uang Muka'}
            </button>
          </div>
        </form>

        {/* TABEL LOG RIWAYAT TERIMA DANA */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-2"><ClipboardList size={18} /> Log Penerimaan Dana</h4>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md uppercase tracking-wide">
              {currentEstate} | {currentPeriode}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] font-bold text-slate-400 uppercase border-b">
                <tr>
                  <th className="py-2">Tanggal</th>
                  <th className="py-2">Keterangan</th>
                  <th className="py-2 text-right">Nominal</th>
                  <th className="py-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {umTerfilter.length === 0 ? (
                  <tr><td colSpan="4" className="py-8 text-center text-slate-400 italic">Belum ada drop uang muka untuk {currentEstate} di periode ini.</td></tr>
                ) : (
                  umTerfilter.map((item) => (
                    <tr key={item.id} className={`hover:bg-slate-50/50 transition ${editingId === item.id ? 'bg-amber-50/40' : ''}`}>
                      <td className="py-3 font-medium">{item.tanggal}</td>
                      <td className="py-3 text-slate-700">{item.keterangan}</td>
                      <td className="py-3 text-right font-bold text-emerald-600">{formatIDR(item.nominal)}</td>
                      <td className="py-3 text-center flex items-center justify-center gap-1">
                        <button type="button" onClick={() => handleEdit(item)} className="text-slate-400 hover:text-amber-600 p-1 rounded hover:bg-slate-100" title="Edit Data">
                          <Edit2 size={13}/>
                        </button>
                        <button type="button" onClick={() => handleDelete(item.id)} className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100" title="Hapus">
                          <Trash2 size={13}/>
                        </button>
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