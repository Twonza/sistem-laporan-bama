import React, { useState, useEffect } from 'react';
import { Download, Calendar, FileSpreadsheet, CheckSquare, Square, Layers } from 'lucide-react';
import { formatIDR, getSystemDate } from '../utils/formatter';
import * as XLSX from 'xlsx';

export default function ExportCenterPage({ currentEstate }) {
  // --- STATE FILTER & PILIHAN ---
  const [halamanTerpilih, setHalamanTerpilih] = useState('nota'); // 'nota', 'uang_muka', 'all'
  const [bulanMulai, setBulanMulai] = useState('');
  const [bulanSelesai, setBulanSelesai] = useState('');
  const [periodePilihan, setPeriodePilihan] = useState({
    'Periode 1': true,
    'Periode 2': true
  });

  // --- STATE DATA MENTAH DARI LOCALSTORAGE ---
  const [notaList, setNotaList] = useState([]);
  const [umList, setUmList] = useState([]);

  // Ambil semua data master saat komponen dimuat atau estate berganti
  useEffect(() => {
    const dataNota = localStorage.getItem('nota_data');
    const dataUM = localStorage.getItem('uang_muka_list');
    
    // Helper untuk migrasi otomatis jika ada data lama yang belum memiliki properti estate
    const dapatkanDataBermigrasi = (rawLocalData) => {
      if (!rawLocalData) return [];
      const parsed = JSON.parse(rawLocalData);
      return parsed.map(item => {
        if (!item.estate) {
          return { ...item, estate: 'Rahayu Estate' }; // Default fallback aman
        }
        return item;
      });
    };

    setNotaList(dapatkanDataBermigrasi(dataNota));
    setUmList(dapatkanDataBermigrasi(dataUM));

    // Set default filter bulan ke tahun berjalan (Januari s.d Desember tahun ini)
    const tahunIni = new Date().getFullYear();
    setBulanMulai(`${tahunIni}-01`);
    setBulanSelesai(`${tahunIni}-12`);
  }, [currentEstate]);

  // --- HANDLER TOGGLE PERIODE ---
  const togglePeriode = (key) => {
    setPeriodePilihan(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // --- FUNGSI UTAMA FILTER DATA (DENGAN FILTER ESTATE) ---
  const saringData = (dataMentah) => {
    return dataMentah.filter(item => {
      if (!item.bulan || !item.periode) return false;

      // 1. Filter Berdasarkan Estate yang Sedang Aktif
      const cocokEstate = item.estate === currentEstate;

      // 2. Filter Rentang Bulan (String Comparison 'YYYY-MM' aman digunakan)
      const cocokBulan = item.bulan >= bulanMulai && item.bulan <= bulanSelesai;

      // 3. Filter Multi-Periode (Periode 1 / Periode 2)
      const cocokPeriode = periodePilihan[item.periode] === true;

      return cocokEstate && cocokBulan && cocokPeriode;
    });
  };

  // --- PROSES EKSPORE KE EXCEL ---
  const handleEksekusiExport = () => {
    // Validasi input rentang
    if (bulanMulai > bulanSelesai) {
      return alert("Format keliru! 'Bulan Mulai' tidak boleh lebih besar dari 'Bulan Selesai'.");
    }
    if (!periodePilihan['Periode 1'] && !periodePilihan['Periode 2']) {
      return alert("Silakan pilih minimal salah satu Periode (Periode 1 atau Periode 2).");
    }

    const wb = XLSX.utils.book_new();
    let adaData = false;

    // A. PEMROSESAN DATA NOTA BELANJA
    if (halamanTerpilih === 'nota' || halamanTerpilih === 'all') {
      const notaTerfilter = saringData(notaList);
      
      if (notaTerfilter.length > 0) {
        adaData = true;
        const barisNota = [];
        
        // Flattening / Bongkar rincian item barang per baris
        notaTerfilter.forEach((nota) => {
          nota.items.forEach((item) => {
            barisNota.push({
              "ID Nota": nota.id,
              "Estate": nota.estate || currentEstate,
              "Tanggal Transaksi": nota.tanggal,
              "Nomor Voucher": nota.noVoucher,
              "Bulan-Tahun": nota.bulan,
              "Periode": nota.periode,
              "Nama Barang": item.nama,
              "Satuan": item.satuan || "Pcs",
              "Qty": Number(item.jumlah),
              "Harga Satuan (Rp)": Number(item.harga),
              "Total Belanja (Rp)": Number(item.jumlah) * Number(item.harga)
            });
          });
        });

        const wsNota = XLSX.utils.json_to_sheet(barisNota);
        wsNota['!cols'] = [
          { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, 
          { wch: 12 }, { wch: 25 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 20 }
        ];
        XLSX.utils.book_append_sheet(wb, wsNota, "Rincian Nota Belanja");
      } else if (halamanTerpilih === 'nota') {
        return alert(`Tidak ada data Nota Belanja ${currentEstate} yang cocok dengan filter tersebut.`);
      }
    }

    // B. PEMROSESAN DATA UANG MUKA
    if (halamanTerpilih === 'uang_muka' || halamanTerpilih === 'all') {
      const umTerfilter = saringData(umList);

      if (umTerfilter.length > 0) {
        adaData = true;
        const barisUM = umTerfilter.map((item, idx) => ({
          "No": idx + 1,
          "ID Transaksi": item.id,
          "Estate": item.estate || currentEstate,
          "Tanggal Terima": item.tanggal,
          "Bulan-Tahun": item.bulan,
          "Periode": item.periode,
          "Keterangan / Sumber Dana": item.keterangan,
          "Nominal Dana Diterima (Rp)": item.nominal
        }));

        const wsUM = XLSX.utils.json_to_sheet(barisUM);
        wsUM['!cols'] = [
          { wch: 5 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 35 }, { wch: 22 }
        ];
        XLSX.utils.book_append_sheet(wb, wsUM, "Log Uang Muka");
      } else if (halamanTerpilih === 'uang_muka') {
        return alert(`Tidak ada data Uang Muka ${currentEstate} yang cocok dengan filter tersebut.`);
      }
    }

    // C. UNDUH FILE JIKA BERHASIL (Sertakan Nama Estate di Judul File)
    if (adaData) {
      const namaEstateBersih = currentEstate.replace(/\s+/g, '_');
      const namaFile = `Ekspor_${namaEstateBersih}_${bulanMulai}_s.d_${bulanSelesai}.xlsx`;
      XLSX.writeFile(wb, namaFile);
    } else {
      alert(`Gagal melakukan ekspor: Sama sekali tidak ditemukan data ${currentEstate} pada rentang filter tersebut.`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* HEADER PAGE */}
      <div className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-2xl text-white shadow-md">
        <div className="bg-white/10 p-3 rounded-xl">
          <FileSpreadsheet size={28} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black uppercase tracking-wide">Pusat Ekspor Laporan Excel</h2>
            <span className="text-xs bg-white text-blue-700 px-2.5 py-0.5 rounded-md font-black uppercase shadow-sm">{currentEstate}</span>
          </div>
          <p className="text-xs text-blue-100 mt-0.5">Ekspor kustom lintas bulan, multi-periode, dan gabungan seluruh database internal operasional.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        
        {/* PANEL FILTER KIRI */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm md:col-span-2 space-y-6">
          
          {/* STEP 1: PILIH SUMBER DATA/HALAMAN */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">1. Pilih Halaman / Kategori Data</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setHalamanTerpilih('nota')}
                className={`p-4 rounded-xl border-2 text-left transition ${halamanTerpilih === 'nota' ? 'border-blue-600 bg-blue-50/40 text-blue-700' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}
              >
                <div className="font-bold text-sm">Nota Belanja</div>
                <div className="text-[10px] opacity-75 mt-0.5">Rincian barang, kuantitas & voucher belanja</div>
              </button>

              <button
                type="button"
                onClick={() => setHalamanTerpilih('uang_muka')}
                className={`p-4 rounded-xl border-2 text-left transition ${halamanTerpilih === 'uang_muka' ? 'border-blue-600 bg-blue-50/40 text-blue-700' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}
              >
                <div className="font-bold text-sm">Uang Muka</div>
                <div className="text-[10px] opacity-75 mt-0.5">Log penerimaan drop dana operasional</div>
              </button>

              <button
                type="button"
                onClick={() => setHalamanTerpilih('all')}
                className={`p-4 rounded-xl border-2 text-left transition ${halamanTerpilih === 'all' ? 'border-purple-600 bg-purple-50/40 text-purple-700' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}
              >
                <div className="font-bold text-sm text-purple-700">Gabungkan Semua</div>
                <div className="text-[10px] opacity-75 mt-0.5">Ekspor sekaligus ke dalam beberapa Sheet terpisah</div>
              </button>
            </div>
          </div>

          {/* STEP 2: RENTANG MULTI BULAN */}
          <div className="space-y-3 border-t pt-4">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-400" /> 2. Tentukan Rentang Bulan & Tahun
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Dari Bulan :</span>
                <input 
                  type="month" 
                  value={bulanMulai} 
                  onChange={e => setBulanMulai(e.target.value)} 
                  className="w-full border rounded-xl px-3 py-2 text-sm outline-none font-medium text-slate-700 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Sampai Bulan :</span>
                <input 
                  type="month" 
                  value={bulanSelesai} 
                  onChange={e => setBulanSelesai(e.target.value)} 
                  className="w-full border rounded-xl px-3 py-2 text-sm outline-none font-medium text-slate-700 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* STEP 3: PILIHAN MULTI PERIODE */}
          <div className="space-y-3 border-t pt-4">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">3. Filter Pilihan Periode</label>
            <div className="flex gap-6">
              <button 
                type="button" 
                onClick={() => togglePeriode('Periode 1')}
                className="flex items-center gap-2 text-sm font-bold text-slate-700 select-none hover:text-blue-600 transition"
              >
                {periodePilihan['Periode 1'] ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} className="text-slate-400" />}
                Periode 1 (Awal Bulan)
              </button>

              <button 
                type="button" 
                onClick={() => togglePeriode('Periode 2')}
                className="flex items-center gap-2 text-sm font-bold text-slate-700 select-none hover:text-blue-600 transition"
              >
                {periodePilihan['Periode 2'] ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} className="text-slate-400" />}
                Periode 2 (Akhir Bulan)
              </button>
            </div>
          </div>

        </div>

        {/* SUMMARY CARD DAN ACTION BUTTON */}
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4 flex flex-col justify-between h-full">
          <div className="space-y-3">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1">
              <Layers size={14} className="text-blue-600" /> Ringkasan Tugas
            </h4>
            
            <div className="bg-white p-3.5 rounded-xl border text-xs space-y-2 text-slate-600 font-medium">
              <div>Target Estate: <b className="text-slate-900 uppercase">{currentEstate}</b></div>
              <div>Modul target: <b className="text-blue-600 uppercase">{halamanTerpilih === 'all' ? 'Semua Halaman' : halamanTerpilih}</b></div>
              <div>Rentang waktu: <b className="text-slate-800">{bulanMulai || '?'}</b> s.d <b className="text-slate-800">{bulanSelesai || '?'}</b></div>
              <div>
                Cakupan: <b className="text-slate-800">
                  {periodePilihan['Periode 1'] && periodePilihan['Periode 2'] ? 'Periode 1 & 2' : periodePilihan['Periode 1'] ? 'Hanya Periode 1' : periodePilihan['Periode 2'] ? 'Hanya Periode 2' : 'Tidak ada'}
                </b>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-400 leading-relaxed">
              *Sistem mengekstrak data rincian dari database lokal secara real-time eksklusif berdasarkan filter unit kerja di atas.
            </p>
          </div>

          <button
            type="button"
            onClick={handleEksekusiExport}
            className="w-full bg-blue-600 text-white font-black py-3 text-xs rounded-xl flex items-center justify-center gap-2 shadow-md hover:bg-blue-700 transition"
          >
            <Download size={15} /> Unduh File Excel (.xlsx)
          </button>
        </div>

      </div>

    </div>
  );
}