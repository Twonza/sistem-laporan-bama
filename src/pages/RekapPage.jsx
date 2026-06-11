import React, { useState, useEffect } from 'react';
import { Printer, FileSpreadsheet, Wallet, ShoppingCart, DollarSign, Calculator, ArrowLeftRight } from 'lucide-react';
import { formatIDR } from '../utils/formatter';
import * as XLSX from 'xlsx';

export default function RekapPage({ currentBulan, currentPeriode, currentEstate }) {
  const [absensi, setAbsensi] = useState([]);
  const [nota, setNota] = useState([]);
  const [uangMuka, setUangMuka] = useState(0);
  const [potonganKantin, setPotonganKantin] = useState([]);

  // Ambil data terbaru dari localStorage setiap kali komponen dimuat atau filter global berubah
  useEffect(() => {
    const dataAbsensi = localStorage.getItem('absensi_data');
    const dataNota = localStorage.getItem('nota_data');
    const dataUM = localStorage.getItem('uang_muka_list');
    const dataPotongan = localStorage.getItem('potongan_kantin_data');

    if (dataAbsensi) setAbsensi(JSON.parse(dataAbsensi));
    if (dataNota) setNota(JSON.parse(dataNota));
    if (dataPotongan) setPotonganKantin(JSON.parse(dataPotongan));
    
    // Hitung otomatis total Uang Muka berdasarkan Periode & Kebun aktif
    if (dataUM) {
      const listUM = JSON.parse(dataUM);
      const totalUM = listUM
        .filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate)
        .reduce((sum, item) => sum + item.nominal, 0);
      setUangMuka(totalUM);
    } else {
      setUangMuka(0);
    }
  }, [currentBulan, currentPeriode, currentEstate]);

  // --- FILTERING DATA BERDASARKAN BULAN, PERIODE, DAN ESTATE AKTIF ---
  const absensiTerfilter = absensi.filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate);
  const notaTerfilter = nota.filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate);
  
  // Ambil semua log potongan kantin yang memotong karyawan dari kebun ini
  const potonganKaryawanKita = potonganKantin.filter(i => 
    i.bulan === currentBulan && 
    i.periode === currentPeriode && 
    i.estateKaryawan === currentEstate
  );

  // Ambil semua log makanan dari luar yang berutang ke kantin kebun ini (Piutang Unit)
  const piutangKantinKita = potonganKantin.filter(i => 
    i.bulan === currentBulan && 
    i.periode === currentPeriode && 
    i.estateKantin === currentEstate && 
    i.estateKaryawan !== currentEstate
  );

  // --- KALKULASI NOMINAL METRIKS FINANSIAL ---
  // 1. Total Jatah Cash Karyawan Murni sebelum dipotong makan kantin
  const totalCashKotor = absensiTerfilter.filter(i => i.pembayaran === 'Cash').reduce((sum, i) => sum + i.total, 0);
  
  // 2. Total akumulasi potongan kantin karyawan internal kebun ini
  const totalPotonganKantinInternal = potonganKaryawanKita.reduce((sum, i) => sum + i.nominal, 0);

  // 3. Jatah Cash Bersih yang riil dibayarkan dari brankas kas kebun saat gajian
  const totalCashBersihDibayarkan = Math.max(0, totalCashKotor - totalPotonganKantinInternal);
  
  // 4. Total Pengeluaran Uang Tunai untuk Belanja Bahan Kantin (Nota Pasar)
  const totalBelanjaKantin = notaTerfilter.reduce((sum, i) => sum + i.total, 0);
  
  // 5. Total Rekapitulasi Serapan Porsi Kantin Internal Kontrak (Info Pembanding)
  const totalPorsiKantinInternal = absensiTerfilter.filter(i => i.pembayaran === 'Kantin').reduce((sum, i) => sum + i.total, 0);

  // 6. Total Nilai Piutang Makan dari luar yang masuk ke kantin kita (Akan ditagih antar unit)
  const totalPiutangMakanLuar = piutangKantinKita.reduce((sum, i) => sum + i.nominal, 0);

  // --- RUMUS ALUR ARUS KAS LAPANGAN ---
  const totalPengeluaranRiil = totalBelanjaKantin + totalCashBersihDibayarkan;
  const sisaUangFisik = uangMuka - totalPengeluaranRiil;

  // Fungsi Export Ringkasan Finansial Multi-Estate ke format Excel Resmi
  const exportLaporanExcel = () => {
    const dataLaporan = [
      ["LAPORAN PERTANGGUNGJAWABAN DANA OPERASIONAL KEBUN"],
      [`Wilayah Unit / Estate: ${currentEstate}`],
      [`Bulan: ${currentBulan} | Periode: ${currentPeriode}`],
      [],
      ["URAIAN ARUS KAS", "NOMINAL"],
      ["(+) TOTAL DANA UANG MUKA", uangMuka],
      ["(-) TOTAL BELANJA KANTIN (NOTA)", totalBelanjaKantin],
      ["(-) TOTAL JATAH CASH BERSIH KARYAWAN", totalCashBersihDibayarkan],
      ["(=) SISA FISIK UANG TUNAI DI BRANKAS", sisaUangFisik],
      [],
      ["DATA TRANSAKSI ANTAR UNIT (REKENING KORAN)"],
      ["Total Gaji Cash Karyawan Ditahan (Potongan Kantin)", totalPotonganKantinInternal],
      ["Total Tagihan Piutang ke Kantin Kebun Lain", totalPiutangMakanLuar],
      [],
      ["EVALUASI INTERNAL: Serapan Porsi Kantin Kontrak", totalPorsiKantinInternal]
    ];

    const ws = XLSX.utils.aoa_to_sheet(dataLaporan);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan Kas Kebun");
    XLSX.writeFile(wb, `Laporan_Kas_${currentEstate.split(' ')[1]}_${currentBulan}_${currentPeriode}.xlsx`);
  };

  return (
    <div className="space-y-6">
      
      {/* TOOLBAR PANEL INTEGRASI (NON-PRINTABLE) */}
      <div className="flex flex-wrap justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-4 non-printable">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-600">
            <Calculator size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800 text-sm">Dashboard Rekapitulasi Akhir Multi-Estate</h2>
            <p className="text-xs text-slate-400">Menghitung otomatis kas keluar riil, integrasi potongan kantin internal & transaksi silang.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={exportLaporanExcel} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition">
            <FileSpreadsheet size={14}/> Export Excel
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition">
            <Printer size={14}/> Cetak / Simpan PDF
          </button>
        </div>
      </div>

      {/* LEMBAR JURNAL PERTANGGUNGJAWABAN RESMI (PRINTABLE-AREA) */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm printable-area">
        
        {/* KOP LAPORAN */}
        <div className="text-center border-b-2 border-slate-800 pb-4 mb-6">
          <h1 className="text-lg font-black uppercase text-slate-900 tracking-wide">Laporan Pertanggungjawaban Dana Operasional Lapangan</h1>
          <div className="text-xs font-bold text-slate-500 mt-1 flex justify-center gap-4 uppercase">
            <span>KEBUN: <b className="text-emerald-600">{currentEstate}</b></span>
            <span>PERIODE: <b className="text-slate-800">{currentPeriode} ({currentBulan})</b></span>
          </div>
        </div>

        {/* IKHTISAR LOGIKA ARUS KAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {/* Uang Muka */}
          <div className="p-4 border rounded-xl bg-slate-50">
            <div className="text-slate-400 font-bold text-[10px] uppercase flex items-center gap-1">
              <DollarSign size={12}/> Uang Muka Awal
            </div>
            <p className="text-base font-black text-slate-800 mt-1">{formatIDR(uangMuka)}</p>
          </div>

          {/* Belanja Kantin */}
          <div className="p-4 border rounded-xl bg-slate-50">
            <div className="text-rose-500 font-bold text-[10px] uppercase flex items-center gap-1">
              <ShoppingCart size={12}/> (-) Belanja Kantin
            </div>
            <p className="text-base font-black text-rose-600 mt-1">{formatIDR(totalBelanjaKantin)}</p>
          </div>

          {/* Jatah Cash Bersih */}
          <div className="p-4 border rounded-xl bg-slate-50">
            <div className="text-rose-500 font-bold text-[10px] uppercase flex items-center gap-1">
              <Wallet size={12}/> (-) Jatah Cash Bersih
            </div>
            <p className="text-base font-black text-rose-600 mt-1">{formatIDR(totalCashBersihDibayarkan)}</p>
            <div className="text-[9px] text-slate-400 mt-0.5 font-medium">Sudah dipotong bon kantin</div>
          </div>

          {/* Sisa Fisik Uang */}
          <div className={`p-4 border rounded-xl shadow-sm text-white transition-colors duration-300 ${sisaUangFisik >= 0 ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            <div className="text-white/80 font-bold text-[10px] uppercase">(=) Sisa Fisik Uang Tunai</div>
            <p className="text-lg font-black mt-1">{formatIDR(sisaUangFisik)}</p>
          </div>
        </div>

        {/* METRIKS LAMPIRAN AUDIT DETAIL */}
        <div className="space-y-6">
          
          {/* Bagian A: Pengeluaran Belanja Logistik Dapur */}
          <div>
            <h3 className="font-bold text-xs text-slate-800 border-b pb-1 mb-2 uppercase tracking-wide">A. Rincian Pengeluaran Belanja Kantin Mandiri (Nota Pasar)</h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b text-slate-400 font-bold">
                  <th className="py-1">Tanggal</th>
                  <th className="py-1">No. Voucher</th>
                  <th className="py-1 text-left">Detail Barang Terbeli</th>
                  <th className="py-1 text-right">Total Biaya</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {notaTerfilter.length === 0 ? (
                  <tr><td colSpan="4" className="py-2 text-center text-slate-400 italic">Belum ada pencatatan nota belanja pada periode ini.</td></tr>
                ) : (
                  notaTerfilter.map(n => (
                    <tr key={n.id}>
                      <td className="py-1.5">{n.tanggal}</td>
                      <td className="py-1.5 font-bold text-slate-800">{n.noVoucher}</td>
                      <td className="py-1.5 text-slate-500 text-[11px]">
                        {n.items.map(i => `${i.nama} (${i.jumlah} ${i.satuan || 'Pcs'})`).join(', ')}
                      </td>
                      <td className="py-1.5 text-right font-semibold text-slate-800">{formatIDR(n.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Bagian B: Tunjangan Tunai Langsung Karyawan */}
          <div>
            <h3 className="font-bold text-xs text-slate-800 border-b pb-1 mb-2 uppercase tracking-wide">B. Rincian Penyerahan Tunjangan Makan Cash (Take Home Pay)</h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b text-slate-400 font-bold">
                  <th className="py-1">Nama Karyawan</th>
                  <th className="py-1">Jatah Awal</th>
                  <th className="py-1 text-right">Potongan Kantin</th>
                  <th className="py-1 text-right">Sisa Tunai Diterima</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {absensiTerfilter.filter(i => i.pembayaran === 'Cash').length === 0 ? (
                  <tr><td colSpan="4" className="py-2 text-center text-slate-400 italic">Tidak ada penyerahan jatah kas tunai karyawan di periode ini.</td></tr>
                ) : (
                  absensiTerfilter.filter(i => i.pembayaran === 'Cash').map(item => {
                    // Cari apakah karyawan ini punya potongan makan kantin
                    const totalPotonganKaryawan = potonganKaryawanKita
                      .filter(p => p.namaKaryawan.toLowerCase() === item.nama.toLowerCase())
                      .reduce((sum, p) => sum + p.nominal, 0);
                    
                    const tunaiBersih = Math.max(0, item.total - totalPotonganKaryawan);

                    return (
                      <tr key={item.id}>
                        <td className="py-1.5">
                          <div className="font-medium text-slate-800">{item.nama}</div>
                          <div className="text-[10px] text-slate-400">{item.jabatan} | {item.hk} HK</div>
                        </td>
                        <td className="py-1.5 text-slate-500">{formatIDR(item.total)}</td>
                        <td className="py-1.5 text-right font-semibold text-rose-600">
                          {totalPotonganKaryawan > 0 ? `-${formatIDR(totalPotonganKaryawan)}` : '0'}
                        </td>
                        <td className="py-1.5 text-right font-black text-slate-800">{formatIDR(tunaiBersih)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Bagian C: Piutang Transaksi Silang Lintas Unit (RK-MU) */}
          <div>
            <h3 className="font-bold text-xs text-slate-800 border-b pb-1 mb-2 uppercase tracking-wide flex items-center gap-1">
              <ArrowLeftRight size={14} className="text-amber-500" /> C. Transaksi Piutang Antar Unit (Karyawan Luar Makan Di Kantin Kita)
            </h3>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b text-slate-400 font-bold">
                  <th className="py-1">Tanggal</th>
                  <th className="py-1">Nama Karyawan Luar</th>
                  <th className="py-1">Asal Unit Kebun</th>
                  <th className="py-1 text-right">Nilai Tagihan Piutang</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {piutangKantinKita.length === 0 ? (
                  <tr><td colSpan="4" className="py-2 text-center text-slate-400 italic">Tidak ada transaksi silang dari kebun luar pada periode ini.</td></tr>
                ) : (
                  piutangKantinKita.map(p => (
                    <tr key={p.id} className="bg-amber-50/10">
                      <td className="py-1.5">{p.tanggal}</td>
                      <td className="py-1.5 font-medium text-slate-800">{p.namaKaryawan}</td>
                      <td className="py-1.5 font-bold text-amber-700 uppercase">{p.estateKaryawan.split(' ')[1]}</td>
                      <td className="py-1.5 text-right font-bold text-emerald-600">+{formatIDR(p.nominal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="mt-2 text-[10px] text-slate-400 font-medium">
              *Nilai tagihan di atas tidak mengurangi isi kas fisik hari ini, melainkan dicatat sebagai piutang klaim kantor pusat kepada unit kebun yang bersangkutan.
            </div>
          </div>

          {/* Bagian D: Evaluasi Konsumsi Porsi Kantin */}
          <div className="bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wide mb-1">D. Laporan Penyerahan Porsi Kantin Internal (Evaluasi Non-Kas)</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Selama rentang periode ini, dapur kantin internal {currentEstate} telah mendistribusikan manfaat porsi makanan setara nilai <b className="text-blue-600 font-bold">{formatIDR(totalPorsiKantinInternal)}</b> kepada staf tetap. Data ini disajikan murni sebagai instrumen audit kecukupan rasio belanja bahan baku terhadap penyerapan riil di lapangan.
            </p>
          </div>

        </div>

        {/* OTORISASI VALIDASI TANDA TANGAN */}
        <div className="mt-12 grid grid-cols-2 text-center text-xs font-bold text-slate-700 gap-12 pt-4">
          <div>
            <p>Dibuat & Dilaporkan Oleh,</p>
            <div className="h-16"></div>
            <p className="underline">( ________________________ )</p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Kerani / Penanggung Jawab Kas Kebun</p>
          </div>
          <div>
            <p>Diperiksa & Disetujui Oleh,</p>
            <div className="h-16"></div>
            <p className="underline">( ________________________ )</p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Sinder Kepala / Manager Estate</p>
          </div>
        </div>

      </div>
    </div>
  );
}