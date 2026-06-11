import React, { useState, useEffect } from 'react';
import { Printer, Calculator } from 'lucide-react';
import { formatIDR } from '../utils/formatter';

export default function FinalJatahCashPage({ currentEstate, currentBulan }) {
  const [listAbsensi, setListAbsensi] = useState([]);
  const [logPotongan, setLogPotongan] = useState([]);

  useEffect(() => {
    const dataAbsensi = localStorage.getItem('absensi_data') || '[]';
    const dataPotongan = localStorage.getItem('potongan_kantin_data') || '[]';
    setListAbsensi(JSON.parse(dataAbsensi));
    setLogPotongan(JSON.parse(dataPotongan));
  }, []);

  const getProcessedData = (periode) => {
    return listAbsensi
      .filter(item => 
        item.estate === currentEstate && 
        item.bulan === currentBulan && 
        item.periode === periode && 
        item.pembayaran === 'Cash'
      )
      .map(karyawan => {
        const totalPotonganKantin = logPotongan
          .filter(potong => String(potong.karyawanId) === String(karyawan.id) && potong.periode === periode)
          .reduce((sum, item) => sum + (Number(item.grandTotal) || 0), 0);
        
        return {
          ...karyawan,
          totalPotonganKantin,
          finalJatahCash: (Number(karyawan.total) || 0) - totalPotonganKantin
        };
      });
  };

  const dataP1 = getProcessedData('Periode 1');
  const dataP2 = getProcessedData('Periode 2');

  // Kalkulasi Summary
  const sumData = (data) => ({
    awal: data.reduce((sum, i) => sum + Number(i.total), 0),
    potong: data.reduce((sum, i) => sum + i.totalPotonganKantin, 0),
    net: data.reduce((sum, i) => sum + i.finalJatahCash, 0)
  });

  const p1Sum = sumData(dataP1);
  const p2Sum = sumData(dataP2);
  const grandTotal = {
    awal: p1Sum.awal + p2Sum.awal,
    potong: p1Sum.potong + p2Sum.potong,
    net: p1Sum.net + p2Sum.net
  };

  const TabelKaryawan = ({ data, summary, title }) => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div className="bg-slate-800 text-white px-4 py-3 font-black text-xs uppercase flex justify-between">
        <span>{title}</span>
      </div>
      <table className="w-full text-xs text-left">
        <thead className="text-slate-400 bg-slate-50 border-b">
          <tr>
            <th className="p-3">Nama Karyawan</th>
            <th className="p-3 text-right">Jatah Awal</th>
            <th className="p-3 text-right">Potongan</th>
            <th className="p-3 text-right">Net</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.length > 0 ? data.map(item => (
            <tr key={item.id} className="hover:bg-slate-50">
              <td className="p-3 font-semibold text-slate-800">{item.nama}</td>
              <td className="p-3 text-right font-mono">{formatIDR(item.total)}</td>
              <td className="p-3 text-right font-mono text-rose-600">-{formatIDR(item.totalPotonganKantin)}</td>
              <td className="p-3 text-right font-bold text-slate-700">{formatIDR(item.finalJatahCash)}</td>
            </tr>
          )) : <tr><td colSpan="4" className="p-4 text-center text-slate-400 italic">Data kosong</td></tr>}
        </tbody>
        <tfoot className="bg-slate-50 font-black text-[11px]">
          <tr>
            <td className="p-3 text-right">TOTAL PERIODE</td>
            <td className="p-3 text-right font-mono">{formatIDR(summary.awal)}</td>
            <td className="p-3 text-right font-mono text-rose-600">-{formatIDR(summary.potong)}</td>
            <td className="p-3 text-right font-mono text-emerald-700">{formatIDR(summary.net)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-black text-slate-800">Rekap Final Jatah Cash</h2>
          <p className="text-xs text-slate-500 font-bold">{currentEstate} | {currentBulan}</p>
        </div>
        <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 print:hidden">
          <Printer size={14} /> Cetak Laporan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TabelKaryawan data={dataP1} summary={p1Sum} title="Periode 1" />
        <TabelKaryawan data={dataP2} summary={p2Sum} title="Periode 2" />
      </div>

      {/* GRAND TOTAL */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <Calculator className="text-blue-200" />
          <h3 className="font-black uppercase tracking-wider">Grand Total (P1 + P2)</h3>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-[10px] text-blue-200 uppercase font-bold">Total Jatah Awal</p>
            <p className="text-lg font-black font-mono">{formatIDR(grandTotal.awal)}</p>
          </div>
          <div>
            <p className="text-[10px] text-blue-200 uppercase font-bold">Total Potongan</p>
            <p className="text-lg font-black font-mono">-{formatIDR(grandTotal.potong)}</p>
          </div>
          <div>
            <p className="text-[10px] text-blue-200 uppercase font-bold">Total Net Cash</p>
            <p className="text-lg font-black font-mono">{formatIDR(grandTotal.net)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}