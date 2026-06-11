import React, { useState, useEffect } from 'react';
import { Utensils, Plus, Trash2, Save, Calendar, ClipboardList, UserCheck } from 'lucide-react';
import { formatIDR, getSystemDate } from '../utils/formatter';

export default function PotonganKantinPage({ currentEstate, currentBulan, currentPeriode }) {
  // --- STATE DATA LOCALSTORAGE ---
  const [listAbsensi, setListAbsensi] = useState([]);
  const [logPotongan, setLogPotongan] = useState([]);

  // --- STATE FORM INPUT ---
  const [selectedKaryawanId, setSelectedKaryawanId] = useState('');
  
  // Struktur baris tanggal dinamis: [{ id, tanggal, pagi: bool, siang: bool, malam: bool }]
  const [rowsMakan, setRowsMakan] = useState([
    { id: Date.now(), tanggal: getSystemDate(), pagi: false, siang: true, malam: false }
  ]);

  // Muat data master absensi dan database potongan saat komponen dimuat
  useEffect(() => {
    const dataAbsensi = localStorage.getItem('absensi_data') || localStorage.getItem('data_absensi');
    const dataPotongan = localStorage.getItem('potongan_kantin_data');

    if (dataAbsensi) {
      try { setListAbsensi(JSON.parse(dataAbsensi)); } catch (e) { console.error(e); }
    }
    if (dataPotongan) {
      try { setLogPotongan(JSON.parse(dataPotongan)); } catch (e) { console.error(e); }
    }
  }, []);

  // Simpan data log potongan setiap ada perubahan data
  useEffect(() => {
    localStorage.setItem('potongan_kantin_data', JSON.stringify(logPotongan));
  }, [logPotongan]);

  // Auto-reset form input jika admin mengubah Estate, Bulan, atau Periode di panel utama
  useEffect(() => {
    setSelectedKaryawanId('');
    setRowsMakan([{ id: Date.now(), tanggal: getSystemDate(), pagi: false, siang: true, malam: false }]);
  }, [currentEstate, currentBulan, currentPeriode]);

  // --- FILTER KARYAWAN AKTIF (MENYESUAIKAN KOLOM 'PEMBAYARAN') ---
  const karyawanTersedia = listAbsensi.filter(item => {
    // 1. Cek kecocokan Kebun dan Periode
    const matchEstate = String(item.estate) === String(currentEstate);
    const matchPeriode = String(item.periode) === String(currentPeriode);

    // 2. Cek kecocokan Bulan (ditambahkan pengaman jika tipe datanya berupa objek bulan atau string raw)
    const bulanItem = item.bulan?.id || item.bulan || '';
    const bulanFilter = currentBulan?.id || currentBulan || '';
    const matchBulan = String(bulanItem) === String(bulanFilter);

    // 3. Ambil data metode berdasarkan properti 'pembayaran' sesuai form absensi Anda
    const nilaiPembayaran = item.pembayaran || item.metode || '';
    const matchCash = String(nilaiPembayaran).toLowerCase().trim() === 'cash';

    return matchEstate && matchBulan && matchPeriode && matchCash;
  });

  // Ambil objek detail data karyawan yang sedang dipilih di form
  const karyawanTerpilih = listAbsensi.find(item => String(item.id) === String(selectedKaryawanId));
  
  // Ambil tarif otomatis dan jatah cash dari data absensi karyawan tersebut
  const tarifBase = karyawanTerpilih?.tarifKantin || karyawanTerpilih?.tarif || 15000; 
  const jatahCash = karyawanTerpilih?.jatahCash || 0;

  // --- LOGIKA DINAMIS MANAJEMEN TANGGAL ---
  const tambahRowTanggal = () => {
    setRowsMakan([...rowsMakan, {
      id: Date.now() + Math.random(),
      tanggal: getSystemDate(),
      pagi: false,
      siang: true,
      malam: false
    }]);
  };

  const hapusRowTanggal = (id) => {
    if (rowsMakan.length === 1) return alert('Minimal harus mencantumkan 1 tanggal transaksi!');
    setRowsMakan(rowsMakan.filter(r => r.id !== id));
  };

  const updateRowField = (id, field, value) => {
    setRowsMakan(rowsMakan.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  // --- RUMUS PERHITUNGAN POTONGAN KANTIN ---
  const hitungTotalRow = (row) => {
    let jumlahCentang = 0;
    if (row.pagi) jumlahCentang += 1;
    if (row.siang) jumlahCentang += 1;
    if (row.malam) jumlahCentang += 1;
    
    return (jumlahCentang / 3) * tarifBase;
  };

  // Grand Total dari akumulasi seluruh tanggal di form
  const grandTotalForm = rowsMakan.reduce((sum, r) => sum + hitungTotalRow(r), 0);

  // --- EKSEKUSI SIMPAN DATA ---
  const handleSimpanTransaksi = (e) => {
    e.preventDefault();
    if (!selectedKaryawanId || !karyawanTerpilih) return alert('Silakan pilih nama karyawan terlebih dahulu!');
    if (grandTotalForm <= 0) return alert('Silakan centang minimal salah satu jadwal makan (Pagi/Siang/Malam)!');

    const dataBaru = {
      id: Date.now(),
      estate: currentEstate,
      bulan: currentBulan?.id || currentBulan,
      periode: currentPeriode,
      karyawanId: karyawanTerpilih.id,
      nama: karyawanTerpilih.nama,
      jabatan: karyawanTerpilih.jabatan || 'Umum',
      detailMakan: rowsMakan.map(r => ({
        tanggal: r.tanggal,
        pagi: r.pagi,
        siang: r.siang,
        malam: r.malam,
        total: hitungTotalRow(r)
      })),
      grandTotal: grandTotalForm
    };

    setLogPotongan([...logPotongan, dataBaru]);
    
    // Reset Form Input ke kondisi semula
    setSelectedKaryawanId('');
    setRowsMakan([{ id: Date.now(), tanggal: getSystemDate(), pagi: false, siang: true, malam: false }]);
    alert(`Berhasil menyimpan data potongan kantin untuk ${karyawanTerpilih.nama}`);
  };

  const handleHapusLog = (id) => {
    if (confirm('Hapus log pencatatan potongan kantin ini?')) {
      setLogPotongan(logPotongan.filter(item => item.id !== id));
    }
  };

  // Filter riwayat yang tampil di tabel bawah agar sinkron dengan filter utama
  const logTerfilter = logPotongan.filter(item => {
    const bItem = item.bulan?.id || item.bulan || '';
    const bFilter = currentBulan?.id || currentBulan || '';
    
    return item.estate === currentEstate &&
      String(bItem) === String(bFilter) &&
      item.periode === currentPeriode;
  });

  return (
    <div className="space-y-6">
      
      {/* HEADER INFO SINKRONISASI FILTER UTAMA */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-sm flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-500 text-white p-2 rounded-xl flex items-center justify-center">
            <Utensils size={18} />
          </div>
          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Mode Penjurnalan Kantin</h3>
            <p className="text-xs font-bold text-slate-200">
              {currentEstate} <span className="mx-1 text-slate-500">•</span> {currentBulan?.nama || currentBulan || ''} <span className="mx-1 text-slate-500">•</span> {currentPeriode}
            </p>
          </div>
        </div>
        <span className="text-[10px] bg-slate-800 text-slate-400 font-bold px-3 py-1 rounded-full border border-slate-700">
          Terintegrasi Filter Utama ({karyawanTersedia.length} Tersedia)
        </span>
      </div>

      {/* WORKSPACE AREA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* FORM INPUT UTAMA */}
        <form onSubmit={handleSimpanTransaksi} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <h4 className="text-xs font-black uppercase text-slate-800 border-b pb-2 flex items-center gap-1.5">
            <UserCheck size={16} className="text-blue-600" /> Input Log Potongan Baru
          </h4>

          {/* PILIH KARYAWAN (NAMA & JABATAN) */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Pilih Karyawan (Metode Cash)</label>
            <select
              value={selectedKaryawanId}
              onChange={e => setSelectedKaryawanId(e.target.value)}
              className="w-full bg-white border font-bold text-xs p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
              required
            >
              <option value="">-- Pilih Nama - Jabatan --</option>
              {karyawanTersedia.map(k => (
                <option key={k.id} value={k.id}>
                  {k.nama} — [{k.jabatan || 'Tanpa Jabatan'}]
                </option>
              ))}
            </select>
          </div>

          {/* INFO JATAH CASH & TARIF OTOMATIS */}
          {karyawanTerpilih && (
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
              <div>
                <span className="text-[9px] font-bold uppercase text-slate-400 block">Jatah Cash Absensi</span>
                <span className="text-xs font-black text-emerald-600 font-mono">{formatIDR(jatahCash)}</span>
              </div>
              <div>
                <span className="text-[9px] font-bold uppercase text-slate-400 block">Tarif Makan Otomatis</span>
                <span className="text-xs font-black text-slate-700 font-mono">{formatIDR(tarifBase)} / Hari</span>
              </div>
            </div>
          )}

          {/* INPUT MULTI TANGGAL DAN PILIHAN MAKAN */}
          <div className="space-y-3 pt-2 border-t">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <Calendar size={12} /> Detail Tanggal & Jadwal Makan
              </label>
              <button 
                type="button" 
                onClick={tambahRowTanggal}
                className="text-[10px] bg-blue-50 text-blue-600 font-black px-2.5 py-1 rounded-lg flex items-center gap-1 hover:bg-blue-100 transition"
              >
                <Plus size={12} /> Tambah Tanggal
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {rowsMakan.map((row) => (
                <div key={row.id} className="flex flex-col gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <input 
                      type="date" 
                      value={row.tanggal} 
                      onChange={e => updateRowField(row.id, 'tanggal', e.target.value)}
                      className="border rounded-lg px-2 py-1 text-xs font-bold outline-none text-slate-700 bg-white" 
                      required 
                    />
                    <button 
                      type="button" 
                      onClick={() => hapusRowTanggal(row.id)}
                      className="text-slate-300 hover:text-rose-600 p-1 transition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* CHECKBOX PILIHAN MAKAN */}
                  <div className="flex justify-between items-center bg-white px-2 py-1.5 rounded-lg border border-slate-100">
                    <div className="flex gap-3">
                      <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                        <input type="checkbox" checked={row.pagi} onChange={e => updateRowField(row.id, 'pagi', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5" /> Pagi
                      </label>
                      <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                        <input type="checkbox" checked={row.siang} onChange={e => updateRowField(row.id, 'siang', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5" /> Siang
                      </label>
                      <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                        <input type="checkbox" checked={row.malam} onChange={e => updateRowField(row.id, 'malam', e.target.checked)} className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5" /> Malam
                      </label>
                    </div>
                    <span className="text-[11px] font-mono font-black text-slate-500">{formatIDR(hitungTotalRow(row))}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SUMMARY FORM */}
          <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 flex justify-between items-center">
            <span className="text-[10px] font-black text-blue-800 uppercase">Grand Total Potongan:</span>
            <span className="text-sm font-black text-blue-700 font-mono">{formatIDR(grandTotalForm)}</span>
          </div>

          <button 
            type="submit" 
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-2.5 text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm uppercase tracking-wider"
          >
            <Save size={14} /> Amankan Transaksi
          </button>
        </form>

        {/* TABEL MONITORING REKAP PERIODE SELEKTIF */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
          <h4 className="font-black text-xs uppercase text-slate-800 flex items-center gap-2">
            <ClipboardList size={18} className="text-emerald-600" /> Riwayat Potongan Periode Ini
          </h4>
          
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase border-b bg-slate-50">
                  <th className="p-3">Nama / Jabatan</th>
                  <th className="p-3 text-center">Jumlah Hari</th>
                  <th className="p-3">Rincian Tanggal</th>
                  <th className="p-3 text-right">Grand Total</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600 font-medium">
                {logTerfilter.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-slate-400 italic bg-slate-50/30">
                      Belum ada data potongan kantin pada kriteria filter aktif saat ini.
                    </td>
                  </tr>
                ) : (
                  logTerfilter.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3">
                        <div className="font-black text-slate-800">{item.nama}</div>
                        <div className="text-[9px] text-blue-600 font-bold uppercase">{item.jabatan}</div>
                      </td>
                      <td className="p-3 text-center font-bold text-slate-700">
                        {item.detailMakan?.length || 0} Hari
                      </td>
                      <td className="p-3 max-w-[200px]">
                        <div className="flex flex-wrap gap-1">
                          {item.detailMakan?.map((dm, idx) => {
                            let psm = [];
                            if (dm.pagi) psm.push('P');
                            if (dm.siang) psm.push('S');
                            if (dm.malam) psm.push('M');
                            return (
                              <span key={idx} className="text-[9px] bg-slate-100 border px-1.5 py-0.5 rounded font-mono text-slate-600" title={`Total: ${formatIDR(dm.total)}`}>
                                {dm.tanggal.split('-')[2] || dm.tanggal} ({psm.join(',')})
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-3 text-right font-black text-rose-600 font-mono">
                        {formatIDR(item.grandTotal)}
                      </td>
                      <td className="p-3 text-center">
                        <button 
                          type="button" 
                          onClick={() => handleHapusLog(item.id)} 
                          className="text-slate-400 hover:text-rose-600 p-1.5 transition"
                        >
                          <Trash2 size={14} />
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