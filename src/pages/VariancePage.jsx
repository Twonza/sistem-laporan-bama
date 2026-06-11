import React, { useState, useEffect } from 'react';
import { BarChart3, HelpCircle, CalendarRange, ArrowUpRight } from 'lucide-react';
import { formatIDR } from '../utils/formatter';

export default function VariancePage({ currentBulan, currentPeriode, currentEstate }) {
  const [absensi, setAbsensi] = useState([]);
  const [nota, setNota] = useState([]);
  const [allUangMuka, setAllUangMuka] = useState([]);
  const [isFullYear, setIsFullYear] = useState(false);

  useEffect(() => {
    const dataAbsensi = localStorage.getItem('absensi_data');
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

    setAbsensi(dapatkanDataBermigrasi(dataAbsensi));
    setNota(dapatkanDataBermigrasi(dataNota));
    setAllUangMuka(dapatkanDataBermigrasi(dataUM));
  }, [currentBulan, currentPeriode, currentEstate]);

  const currentYear = currentBulan ? currentBulan.split('-')[0] : new Date().getFullYear().toString();

  const namaBulanIndo = {
    '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
    '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
    '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
  };

  const dapatkanNamaBulan = (kodeBulan) => {
    const [thn, bln] = kodeBulan.split('-');
    return namaBulanIndo[bln] ? `${namaBulanIndo[bln]} ${thn}` : kodeBulan;
  };

  // --- LOGIKA MENGHITUNG SALDO AWAL DARI TAHUN SEBELUMNYA BERDASARKAN ESTATE ACTIVE ---
  const hitungSaldoAwalTahunLalu = () => {
    const tahunAktifAngka = parseInt(currentYear, 10);

    // 1. Ambil semua Uang Muka dari tahun-tahun sebelum tahun aktif milik estate saat ini
    const umTahunLalu = allUangMuka.filter(item => {
      if (!item.bulan || item.estate !== currentEstate) return false;
      const thnItem = parseInt(item.bulan.split('-')[0], 10);
      return thnItem < tahunAktifAngka;
    }).reduce((sum, item) => sum + item.nominal, 0);

    // 2. Ambil semua pengeluaran nyata (Realisasi) dari tahun-tahun sebelum tahun aktif milik estate saat ini
    const realisasiTahunLalu = nota.filter(item => {
      if (!item.bulan || item.estate !== currentEstate) return false;
      const thnItem = parseInt(item.bulan.split('-')[0], 10);
      return thnItem < tahunAktifAngka;
    }).reduce((sum, item) => sum + item.total, 0);

    // 3. Ambil sisa cash dari absensi di tahun lalu milik estate saat ini
    const absensiCashTahunLalu = absensi.filter(item => {
      if (!item.bulan || item.estate !== currentEstate) return false;
      const thnItem = parseInt(item.bulan.split('-')[0], 10);
      return thnItem < tahunAktifAngka && item.pembayaran === 'Cash';
    }).reduce((sum, item) => sum + item.total, 0);

    return umTahunLalu - (realisasiTahunLalu + absensiCashTahunLalu);
  };

  const saldoAwalTahunIni = hitungSaldoAwalTahunLalu();

  // --- LOGIKA AGREGASI DATA KELOMPOK BARIS ---
  let barisData = [];
  let akumulasiSaldoFisik = saldoAwalTahunIni;

  if (isFullYear) {
    const daftarBulan = Array.from({ length: 12 }, (_, i) => {
      const m = (i + 1).toString().padStart(2, '0');
      return `${currentYear}-${m}`;
    });
    const daftarPeriode = ['Periode 1', 'Periode 2'];

    daftarBulan.forEach(bln => {
      let dataPeriodeBulanIni = [];

      daftarPeriode.forEach(prd => {
        const umBulanIni = allUangMuka.filter(i => i.bulan === bln && i.periode === prd && i.estate === currentEstate).reduce((sum, i) => sum + i.nominal, 0);
        const absensiFilter = absensi.filter(i => i.bulan === bln && i.periode === prd && i.estate === currentEstate);
        const notaFilter = nota.filter(i => i.bulan === bln && i.periode === prd && i.estate === currentEstate);

        const absKantin = absensiFilter.filter(i => i.pembayaran === 'Kantin').reduce((sum, i) => sum + i.total, 0);
        const absCash = absensiFilter.filter(i => i.pembayaran === 'Cash').reduce((sum, i) => sum + i.total, 0);
        const totalAbs = absKantin + absCash;

        const totalBelanja = notaFilter.reduce((sum, i) => sum + i.total, 0);
        const totalReal = totalBelanja + absCash;

        if (umBulanIni > 0 || totalAbs > 0 || totalReal > 0) {
          const varRealisasi = umBulanIni - totalReal;
          akumulasiSaldoFisik += varRealisasi;

          dataPeriodeBulanIni.push({
            type: 'data',
            bulan: bln,
            periode: prd,
            uangMuka: umBulanIni,
            absensi: totalAbs,
            realisasi: totalReal,
            varAbsensi: umBulanIni - totalAbs,
            varRealisasi: varRealisasi,
            saldoToDate: akumulasiSaldoFisik
          });
        }
      });

      if (dataPeriodeBulanIni.length > 0) {
        barisData.push(...dataPeriodeBulanIni);

        const subUM = dataPeriodeBulanIni.reduce((sum, i) => sum + i.uangMuka, 0);
        const subAbs = dataPeriodeBulanIni.reduce((sum, i) => sum + i.absensi, 0);
        const subReal = dataPeriodeBulanIni.reduce((sum, i) => sum + i.realisasi, 0);

        barisData.push({
          type: 'subtotal',
          label: `Subtotal ${dapatkanNamaBulan(bln)}`,
          uangMuka: subUM,
          absensi: subAbs,
          realisasi: subReal,
          varAbsensi: subUM - subAbs,
          varRealisasi: subUM - subReal,
          saldoToDate: akumulasiSaldoFisik
        });
      }
    });
  } else {
    // Mode Single Periode Aktif & Estate Aktif
    const umBulanIni = allUangMuka.filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate).reduce((sum, i) => sum + i.nominal, 0);
    const absensiFilter = absensi.filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate);
    const notaFilter = nota.filter(i => i.bulan === currentBulan && i.periode === currentPeriode && i.estate === currentEstate);

    const absKantin = absensiFilter.filter(i => i.pembayaran === 'Kantin').reduce((sum, i) => sum + i.total, 0);
    const absCash = absensiFilter.filter(i => i.pembayaran === 'Cash').reduce((sum, i) => sum + i.total, 0);
    const totalAbs = absKantin + absCash;

    const totalBelanja = notaFilter.reduce((sum, i) => sum + i.total, 0);
    const totalReal = totalBelanja + absCash;
    const varRealisasi = umBulanIni - totalReal;

    barisData.push({
      type: 'data',
      bulan: currentBulan,
      periode: currentPeriode,
      uangMuka: umBulanIni,
      absensi: totalAbs,
      realisasi: totalReal,
      varAbsensi: umBulanIni - totalAbs,
      varRealisasi: varRealisasi,
      saldoToDate: saldoAwalTahunIni + varRealisasi
    });
  }

  // --- HITUNG GRAND TOTAL AKHIR ---
  const dataHanyaMurni = barisData.filter(i => i.type === 'data');
  const totalUM_All = dataHanyaMurni.reduce((sum, i) => sum + i.uangMuka, 0);
  const totalAbs_All = dataHanyaMurni.reduce((sum, i) => sum + i.absensi, 0);
  const totalReal_All = dataHanyaMurni.reduce((sum, i) => sum + i.realisasi, 0);
  const totalVarAbs_All = totalUM_All - totalAbs_All;
  const totalVarReal_All = totalUM_All - totalReal_All;

  return (
    <div className="space-y-6">
      
      {/* CARD HIGHLIGHT SALDO AWAL TAHUN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Pindahan Tahun Lalu</p>
              <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-black uppercase tracking-tight">{currentEstate}</span>
            </div>
            <h3 className={`text-xl font-black mt-1 ${saldoAwalTahunIni >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
              {formatIDR(saldoAwalTahunIni)}
            </h3>
          </div>
          <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
            <ArrowUpRight size={20} />
          </div>
        </div>
      </div>

      {/* SWITCH CAKUPAN FILTER */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-50 p-2.5 rounded-xl text-blue-600">
            <CalendarRange size={20} />
          </div>
          <div>
            <h2 className="font-black text-slate-800 text-sm uppercase flex items-center gap-2">
              <span>Cakupan Analisis Varians</span>
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md font-bold uppercase">{currentEstate}</span>
            </h2>
            <p className="text-xs text-slate-400">Menghitung akumulasi kas mengalir secara estafet lintas tahun anggaran.</p>
          </div>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-stretch sm:self-auto">
          <button
            onClick={() => setIsFullYear(false)}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition ${!isFullYear ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Sesuai Filter Atas
          </button>
          <button
            onClick={() => setIsFullYear(true)}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition ${isFullYear ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Semua Periode (1 Tahun {currentYear})
          </button>
        </div>
      </div>

      {/* TABEL MATRIKS VARIANS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
            <BarChart3 size={15} className="text-purple-600" /> 
            Lembar Matriks Komparasi & Saldo Berjalan {isFullYear ? `Tahunan (${currentYear})` : 'Bulanan'} — {currentEstate}
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200">
                <th className="p-4">Bulan</th>
                <th className="p-4">Periode / Keterangan</th>
                <th className="p-4 text-emerald-600">Uang Muka (UM)</th>
                <th className="p-4 text-indigo-600">Data Absensi</th>
                <th className="p-4 text-amber-600">Realisasi (Nota+Cash)</th>
                <th className="p-4 text-center">Varians 1 (UM vs Absen)</th>
                <th className="p-4 text-center">Varians 2 (UM vs Riil)</th>
                <th className="p-4 text-right bg-blue-50/50 text-blue-700">Saldo To-Date (Fisik Kas)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
              
              {/* BARIS INFORMASI SALDO AWAL TAHUNAN */}
              {isFullYear && (
                <tr className="bg-slate-50/70 text-slate-500 italic">
                  <td className="p-4 font-bold text-slate-400">Pindahan</td>
                  <td className="p-4 font-medium">Saldo Awal dari Tahun Sebelumnya ({currentEstate})</td>
                  <td colSpan={5} className="p-4 text-right text-[11px]">Nilai Kumulatif Lama →</td>
                  <td className="p-4 text-right font-black text-blue-600 bg-blue-50/10">{formatIDR(saldoAwalTahunIni)}</td>
                </tr>
              )}

              {barisData.map((row, idx) => {
                if (row.type === 'data') {
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 transition">
                      <td className="p-4 text-blue-600 uppercase font-bold">{row.bulan}</td>
                      <td className="p-4 text-slate-500 font-medium">{row.periode}</td>
                      <td className="p-4 font-black text-slate-800">{formatIDR(row.uangMuka)}</td>
                      <td className="p-4 text-indigo-600">{formatIDR(row.absensi)}</td>
                      <td className="p-4 text-amber-600">{formatIDR(row.realisasi)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[11px] block font-black ${row.varAbsensi >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {row.varAbsensi >= 0 ? '+' : ''}{formatIDR(row.varAbsensi)}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[11px] block font-black ${row.varRealisasi >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {row.varRealisasi >= 0 ? '+' : ''}{formatIDR(row.varRealisasi)}
                        </span>
                      </td>
                      <td className={`p-4 text-right font-black bg-blue-50/20 ${row.saldoToDate >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                        {formatIDR(row.saldoToDate)}
                      </td>
                    </tr>
                  );
                }

                if (row.type === 'subtotal') {
                  return (
                    <tr key={idx} className="bg-slate-100/80 text-slate-900 border-y border-slate-200">
                      <td className="p-4 text-slate-400 font-normal italic">↳ Total</td>
                      <td className="p-4 font-black text-slate-700 text-xs tracking-wide">{row.label}</td>
                      <td className="p-4 font-black text-emerald-700">{formatIDR(row.uangMuka)}</td>
                      <td className="p-4 font-black text-indigo-700">{formatIDR(row.absensi)}</td>
                      <td className="p-4 font-black text-amber-700">{formatIDR(row.realisasi)}</td>
                      <td className="p-4 text-center font-black">
                        <span className={row.varAbsensi >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                          {row.varAbsensi >= 0 ? '+' : ''}{formatIDR(row.varAbsensi)}
                        </span>
                      </td>
                      <td className="p-4 text-center font-black">
                        <span className={row.varRealisasi >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                          {row.varRealisasi >= 0 ? '+' : ''}{formatIDR(row.varRealisasi)}
                        </span>
                      </td>
                      <td className={`p-4 text-right font-black bg-blue-100/40 text-sm ${row.saldoToDate >= 0 ? 'text-blue-800' : 'text-rose-800'}`}>
                        {formatIDR(row.saldoToDate)}
                      </td>
                    </tr>
                  );
                }
                return null;
              })}

              {/* BARIS PALING BAWAH: GRAND TOTAL */}
              {dataHanyaMurni.length > 1 && (
                <tr className="bg-slate-900 text-white font-black text-xs border-t-2 border-slate-800">
                  <td colSpan={2} className="p-4 text-right uppercase tracking-wider text-slate-400 font-bold text-[10px]">
                    Grand Total Varians {currentEstate} Tahun Ini:
                  </td>
                  <td className="p-4 text-emerald-400">{formatIDR(totalUM_All)}</td>
                  <td className="p-4 text-indigo-300">{formatIDR(totalAbs_All)}</td>
                  <td className="p-4 text-amber-300">{formatIDR(totalReal_All)}</td>
                  <td className="p-4 text-center">
                    <span className={totalVarAbs_All >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {totalVarAbs_All >= 0 ? '+' : ''}{formatIDR(totalVarAbs_All)}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className={totalVarReal_All >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {totalVarReal_All >= 0 ? '+' : ''}{formatIDR(totalVarReal_All)}
                    </span>
                  </td>
                  <td className="p-4 text-right text-blue-300 bg-slate-800 font-black text-sm">
                    {formatIDR(saldoAwalTahunIni + totalVarReal_All)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* METODE AUDIT */}
      <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300 text-xs text-slate-600 space-y-1.5">
        <h5 className="font-bold text-slate-700 flex items-center gap-1.5">
          <HelpCircle size={14} /> Bagaimana Saldo Lintas Tahun Dihitung?
        </h5>
        <p className="leading-relaxed">
          Sistem secara otomatis memeriksa seluruh data transaksi di bawah tahun <b>{currentYear}</b> khusus untuk <b>{currentEstate}</b>. Total urutan akumulasi sisa kas bersih terdahulu langsung dipasang sebagai <b>Saldo Pindahan Tahun Lalu</b>, menjamin sinkronisasi arus fisik kas tetap akurat secara independen antar-estate.
        </p>
      </div>

    </div>
  );
}