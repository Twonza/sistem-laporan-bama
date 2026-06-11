// Format angka ke Rupiah
export const formatIDR = (val) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(val || 0);
};

// Ambil bulan sekarang (Format: YYYY-MM) untuk default state
export const getSystemMonth = () => new Date().toISOString().slice(0, 7);

// Ambil tanggal sekarang (Format: YYYY-MM-DD)
export const getSystemDate = () => new Date().toISOString().slice(0, 10);