import { useState } from 'react';
import { getSystemMonth } from '../utils/formatter';

export function useGlobalFilter() {
  const [currentBulan, setCurrentBulan] = useState(getSystemMonth());
  const [currentPeriode, setCurrentPeriode] = useState('Periode 1');

  return {
    currentBulan,
    setCurrentBulan,
    currentPeriode,
    setCurrentPeriode
  };
}