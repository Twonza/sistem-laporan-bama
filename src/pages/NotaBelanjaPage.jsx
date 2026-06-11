import React, { useState, useEffect } from 'react';
import { Trash2, Save, ShoppingCart, X, ClipboardList, Eye, Download, Upload, Edit2 } from 'lucide-react';
import { formatIDR, getSystemDate } from '../utils/formatter';
import * as XLSX from 'xlsx';
// 1. IMPORT FIREBASE
import { db } from '../firebase'; 
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";

export default function NotaBelanjaPage({ currentBulan, currentPeriode, currentEstate }) {
  const [notaList, setNotaList] = useState([]);
  const [tanggal, setTanggal] = useState(getSystemDate());
  const [noVoucher, setNoVoucher] = useState('');
  const [items, setItems] = useState([{ nama: '', satuan: 'Pcs', jumlah: 1, harga: 0 }]);
  const [reviewId, setReviewId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // 2. AMBIL DATA DARI FIREBASE
  useEffect(() => {
    const fetchData = async () => {
      try {
        const q = query(
        collection(db, "nota_belanja"), 
        where("estate", "==", currentEstate),
        where("bulan", "==", currentBulan),
        where("periode", "==", currentPeriode)
      );
      const querySnapshot = await getDocs(q);
      const dataFirebase = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setNotaList(dataFirebase);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    }
  };
  fetchData();
}, [currentEstate, currentBulan, currentPeriode]);

  const handleAddItem = () => setItems([...items, { nama: '', satuan: 'Pcs', jumlah: 1, harga: 0 }]);
  const handleRemoveItem = (idx) => items.length > 1 && setItems(items.filter((_, i) => i !== idx));
  const handleItemChange = (idx, field, value) => {
    const newItems = [...items];
    newItems[idx][field] = value;
    setItems(newItems);
  };

  const totalBelanja = items.reduce((sum, item) => sum + (Number(item.jumlah) * Number(item.harga)), 0);

  const handleEdit = (nota) => {
    setIsEditing(true);
    setEditingId(nota.id);
    setTanggal(nota.tanggal);
    setNoVoucher(nota.noVoucher);
    setItems(nota.items.map(it => ({ ...it })));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingId(null);
    setTanggal(getSystemDate());
    setNoVoucher('');
    setItems([{ nama: '', satuan: 'Pcs', jumlah: 1, harga: 0 }]);
  };

  // 3. HANDLER SIMPAN & UPDATE (FIREBASE)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0 || totalBelanja <= 0) return alert('Daftar belanja tidak boleh kosong!');

    const dataPayload = {
      bulan: currentBulan,
      periode: currentPeriode,
      estate: currentEstate,
      tanggal,
      noVoucher: noVoucher.trim().toUpperCase(),
      items: items.map(it => ({ ...it, nama: it.nama.trim(), satuan: it.satuan.trim() })),
      total: totalBelanja
    };

    try {
      if (isEditing) {
        await updateDoc(doc(db, "nota_belanja", editingId), dataPayload);
        setNotaList(notaList.map(n => n.id === editingId ? { ...dataPayload, id: editingId } : n));
        alert("Nota berhasil diperbarui!");
      } else {
        const docRef = await addDoc(collection(db, "nota_belanja"), dataPayload);
        setNotaList([...notaList, { ...dataPayload, id: docRef.id }]);
        alert("Nota berhasil disimpan ke Cloud!");
      }
      handleCancelEdit();
    } catch (error) {
      alert("Gagal menyimpan ke database. Periksa koneksi Anda.");
    }
  };

  // 4. HANDLER DELETE (FIREBASE)
  const handleDelete = async (id) => {
    if (confirm('Hapus nota belanja ini?')) {
      try {
        await deleteDoc(doc(db, "nota_belanja", id));
        setNotaList(notaList.filter(n => n.id !== id));
        if (editingId === id) handleCancelEdit();
      } catch (error) {
        alert("Gagal menghapus data.");
      }
    }
  };

  const unduhTemplateNota = () => {
    const headers = [["Nomor Voucher", "Tanggal (YYYY-MM-DD)", "Nama Barang", "Satuan", "Banyaknya Qty", "Harga Satuan"]];
    const ws = XLSX.utils.aoa_to_sheet(headers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Nota");
    XLSX.writeFile(wb, `Template_Nota_${currentEstate}.xlsx`);
  };

  // 5. IMPORT EXCEL (Batch Insert ke Firebase)
  const handleImportExcelNota = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const dataJson = XLSX.utils.sheet_to_json(ws);

        const batchPromises = dataJson.map(async (row) => {
           const newData = {
              bulan: currentBulan,
              periode: currentPeriode,
              estate: currentEstate,
              tanggal: row["Tanggal (YYYY-MM-DD)"] || getSystemDate(),
              noVoucher: String(row["Nomor Voucher"]).toUpperCase(),
              items: [{ nama: row["Nama Barang"], satuan: row["Satuan"], jumlah: row["Banyaknya Qty"], harga: row["Harga Satuan"] }],
              total: Number(row["Banyaknya Qty"]) * Number(row["Harga Satuan"])
           };
           const ref = await addDoc(collection(db, "nota_belanja"), newData);
           return { ...newData, id: ref.id };
        });

        const newItems = await Promise.all(batchPromises);
        setNotaList(prev => [...prev, ...newItems]);
        alert(`Berhasil import ${newItems.length} nota.`);
      } catch (err) {
        alert("Gagal memproses file Excel.");
      }
    };
    reader.readAsBinaryString(file);
  };

  const notaTerfilter = notaList.filter(n => 
    n.bulan === currentBulan && 
    n.periode === currentPeriode
  );
  
  const grandTotalBelanja = notaTerfilter.reduce((sum, n) => sum + n.total, 0);

  return (
    <div className="space-y-6">
      {/* (UI Tetap Sama Seperti Kode Anda Sebelumnya...) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm max-w-sm flex flex-col gap-1">
        <p className="text-xs font-bold text-slate-400 uppercase">Total Pengeluaran Nota Belanja</p>
        <p className="text-[10px] font-black text-blue-600 uppercase bg-blue-50 w-max px-2 py-0.5 rounded tracking-wider">{currentEstate}</p>
        <h3 className="text-2xl font-black text-blue-600 mt-1">{formatIDR(grandTotalBelanja)}</h3>
      </div>

      {/* TOOLBOX EXCEL BAR */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm justify-between">
        <div className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <span>Import Log Nota via Excel:</span>
          <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-bold uppercase">{currentEstate}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={unduhTemplateNota} className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition">
            <Download size={14} /> Unduh Template Nota
          </button>
          <label className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 transition cursor-pointer">
            <Upload size={14} /> Upload Excel Nota
            <input type="file" accept=".xlsx, .xls" onChange={handleImportExcelNota} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* FORM INPUT MANUAL / EDIT FORM */}
        <form onSubmit={handleSubmit} className={`bg-white p-6 rounded-2xl shadow-sm border lg:col-span-2 space-y-4 transition-all duration-300 ${isEditing ? 'border-amber-400 bg-amber-50/10' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <ShoppingCart className={isEditing ? 'text-amber-500' : 'text-blue-600'} size={20} />
              <h3>{isEditing ? 'Perbarui Nota Belanja' : 'Input Nota Belanja'}</h3>
            </div>
            {isEditing && (
              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md font-bold uppercase">
                Mode Edit
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Tanggal Transaksi</label>
              <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-400">Nomor Voucher</label>
              <input type="text" placeholder="Misal: VOU-001" value={noVoucher} onChange={e => setNoVoucher(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm font-bold uppercase text-slate-700 outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>
          </div>

          {/* SECTION DYNAMIC REPEATER */}
          <div className="space-y-2 border-t pt-3">
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-2">Daftar Barang Belanja</label>
            
            <div className="flex gap-2 text-[10px] font-black uppercase text-slate-400 px-1 border-b pb-1">
              <span className="flex-[2]">Nama Barang</span>
              <span className="w-16 text-center">Satuan</span>
              <span className="w-14 text-center text-blue-600 bg-blue-50/50 rounded">Qty</span>
              <span className="w-24 text-right text-emerald-600 bg-emerald-50/50 rounded pr-1">Harga</span>
              <span className="w-24 text-right text-purple-600 bg-purple-50/50 rounded pr-1">Total</span>
              <span className="w-6"></span>
            </div>

            {items.map((item, idx) => {
              const totalBaris = Number(item.jumlah) * Number(item.harga);
              return (
                <div key={idx} className="flex gap-2 items-center">
                  <input type="text" placeholder="Ayam Potong" value={item.nama} onChange={e => handleItemChange(idx, 'nama', e.target.value)} className="flex-[2] border rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:ring-1 focus:ring-slate-400" required />
                  <input type="text" placeholder="Kg/Pcs" value={item.satuan} onChange={e => handleItemChange(idx, 'satuan', e.target.value)} className="w-16 border rounded-lg px-1.5 py-1.5 text-xs text-center font-semibold text-slate-700 outline-none focus:ring-1 focus:ring-slate-400" required />
                  <input type="number" placeholder="0" value={item.jumlah} onChange={e => handleItemChange(idx, 'jumlah', e.target.value)} className="w-14 border bg-blue-50/20 border-blue-100 text-blue-700 font-bold rounded-lg px-1 py-1.5 text-xs text-center outline-none focus:ring-1 focus:ring-blue-400" min="1" required />
                  <input type="number" placeholder="0" value={item.harga} onChange={e => handleItemChange(idx, 'harga', e.target.value)} className="w-24 border bg-emerald-50/20 border-emerald-100 text-emerald-700 font-mono rounded-lg px-1.5 py-1.5 text-xs text-right outline-none focus:ring-1 focus:ring-emerald-400" min="0" required />
                  <div className="w-24 bg-purple-50/40 border border-purple-100 text-purple-700 font-mono text-xs font-bold text-right px-2 py-1.5 rounded-lg select-none">
                    {formatIDR(totalBaris)}
                  </div>
                  <button type="button" onClick={() => handleRemoveItem(idx)} className="text-slate-400 hover:text-rose-600 p-1 w-6 flex items-center justify-center" disabled={items.length === 1}><X size={14}/></button>
                </div>
              );
            })}
            <button type="button" onClick={handleAddItem} className="text-[11px] font-bold text-blue-600 hover:underline block pt-1">+ Tambah Baris Barang Baru</button>
          </div>

          <div className="border-t pt-4 flex justify-between items-center">
            <div className="text-xs font-bold text-slate-500">Total Nota ini: <span className="text-base font-black text-blue-600 block">{formatIDR(totalBelanja)}</span></div>
            <div className="flex gap-2">
              {isEditing && (
                <button type="button" onClick={handleCancelEdit} className="bg-slate-200 text-slate-700 font-bold px-4 py-2.5 text-xs rounded-xl flex items-center gap-1 hover:bg-slate-300 transition">
                  Batal
                </button>
              )}
              <button type="submit" className={`font-bold px-5 py-2.5 text-xs rounded-xl flex items-center gap-1.5 shadow-sm text-white transition ${isEditing ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
                <Save size={14}/> {isEditing ? 'Perbarui Nota' : 'Simpan Nota'}
              </button>
            </div>
          </div>
        </form>

        {/* TABEL LOG RIWAYAT & REVIEW DETAIL */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-2"><ClipboardList size={18} /> Riwayat Nota ({currentPeriode})</h4>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md uppercase tracking-wide">
              {currentEstate}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] font-bold text-slate-400 uppercase border-b">
                <tr>
                  <th className="py-2">Tanggal</th>
                  <th className="py-2">No. Voucher</th>
                  <th className="py-2 text-right">Total Nominal</th>
                  <th className="py-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {notaTerfilter.length === 0 ? (
                  <tr><td colSpan="4" className="py-8 text-center text-slate-400 italic">Belum ada catatan nota belanja untuk {currentEstate} di periode ini.</td></tr>
                ) : (
                  notaTerfilter.map((nota) => (
                    <React.Fragment key={nota.id}>
                      <tr className={`hover:bg-slate-50/50 transition ${editingId === nota.id ? 'bg-amber-50/40' : ''}`}>
                        <td className="py-3 font-medium">{nota.tanggal}</td>
                        <td className="py-3 font-bold text-slate-800">{nota.noVoucher}</td>
                        <td className="py-3 text-right font-bold text-blue-600">{formatIDR(nota.total)}</td>
                        <td className="py-3 flex justify-center gap-1">
                          <button type="button" onClick={() => setReviewId(reviewId === nota.id ? null : nota.id)} className="text-slate-500 hover:text-blue-600 p-1 rounded hover:bg-slate-100 flex items-center justify-center" title="Review Item"><Eye size={14}/></button>
                          <button type="button" onClick={() => handleEdit(nota)} className="text-slate-500 hover:text-amber-600 p-1 rounded hover:bg-slate-100 flex items-center justify-center" title="Edit Nota"><Edit2 size={13}/></button>
                          <button type="button" onClick={() => handleDelete(nota.id)} className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100 flex items-center justify-center" title="Hapus"><Trash2 size={14}/></button>
                        </td>
                      </tr>
                      {/* REVIEW EXPANDABLE ROW */}
                      {reviewId === nota.id && (
                        <tr>
                          <td colSpan="4" className="bg-slate-50 p-4 border-l-2 border-blue-500 rounded-r-lg">
                            <p className="font-bold text-xs text-slate-700 mb-2">Review Belanja Voucher {nota.noVoucher}:</p>
                            <div className="space-y-1 max-w-xl">
                              {nota.items.map((it, i) => (
                                <div key={i} className="flex justify-between text-xs text-slate-500 border-b border-dashed pb-1">
                                  <span>• {it.nama} <b className="text-blue-600 font-bold">({it.jumlah} {it.satuan || 'Pcs'} x {formatIDR(it.harga)})</b></span>
                                  <span className="font-mono font-semibold text-slate-700">{formatIDR(it.jumlah * it.harga)}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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