import React, { useState, useEffect } from 'react';
import { Calculator, RefreshCw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const RATES = {
  USD: 300.50, // Approx Rate
  EUR: 325.20,
  GBP: 380.10,
  SAR: 80.15,  // Saudi Riyal
  AED: 81.80,  // UAE Dirham
  QAR: 82.50,  // Qatari Riyal
  KWD: 975.00, // Kuwaiti Dinar
  RON: 65.40   // Romanian Leu
};

const SalaryConverter: React.FC = () => {
  const { t } = useLanguage();
  const [amount, setAmount] = useState<string>('1000');
  const [currency, setCurrency] = useState<keyof typeof RATES>('USD');
  const [result, setResult] = useState<number>(0);

  useEffect(() => {
    const val = parseFloat(amount);
    if (!isNaN(val)) {
      setResult(val * RATES[currency]);
    } else {
      setResult(0);
    }
  }, [amount, currency]);

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
          <Calculator size={24} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-900">{t('converter.title')}</h3>
          <p className="text-slate-500 text-sm">{t('converter.desc')}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('converter.amount')}</label>
          <input 
            type="number" 
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('converter.currency')}</label>
          <select 
            value={currency}
            onChange={(e) => setCurrency(e.target.value as keyof typeof RATES)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-white"
          >
            {Object.keys(RATES).map((curr) => (
              <option key={curr} value={curr}>{curr}</option>
            ))}
          </select>
        </div>

        <div className="pt-4 border-t border-slate-100 mt-4">
          <label className="block text-sm font-medium text-slate-500 mb-1">{t('converter.result')}</label>
          <div className="text-3xl font-bold text-blue-700">
            LKR {result.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <RefreshCw size={10} /> Market rates are approximate.
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalaryConverter;