import { useState } from 'react';
import { App } from '../../App';
import { DynamicUpiQrCode } from '../common/DynamicUpiQrCode';
import { QrCodeIcon, SmartphoneIcon, XIcon } from '../icons';
import { UPI_APPS } from '../../config/constants';


export function UpiPaymentModal({ amount, collegeId, onClose, onPaymentComplete }) {
  const [selectedApp, setSelectedApp] = useState('gpay');
  const [customUpiId, setCustomUpiId] = useState('');
  const [upiError, setUpiError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const upiUri = `upi://pay?pa=snackbell@icici&pn=SnackBellCanteen&am=${amount}&cu=INR&tn=${collegeId}`;

  const handlePayNow = () => {
    setUpiError('');
    const trimmedUpi = customUpiId.trim();

    if (trimmedUpi) {
      const upiRegex = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
      if (!upiRegex.test(trimmedUpi)) {
        setUpiError('Please enter a valid UPI ID (e.g., student@okicici or 9876543210@ybl).');
        return;
      }
    }

    const appObj = UPI_APPS.find((a) => a.id === selectedApp);
    const methodLabel = trimmedUpi
      ? `UPI ID (${trimmedUpi})`
      : `${appObj ? appObj.fullName : 'UPI App'} QR/App`;

    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onPaymentComplete(methodLabel);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-orange-100 my-auto max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <SmartphoneIcon className="w-5 h-5 text-yellow-300" />
            <div>
              <h3 className="text-sm font-extrabold">SNACK BELL • Secure UPI</h3>
              <p className="text-[11px] text-slate-400">Instant Token Generation</p>
            </div>
          </div>
          {!isProcessing && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <XIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        {isProcessing ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full border-4 border-orange-200 border-t-orange-600 animate-spin" />
            <h4 className="text-lg font-extrabold text-slate-900">Verifying UPI Payment...</h4>
            <p className="text-xs text-slate-500">
              Confirming ₹{amount} transaction &amp; generating your unique 3-digit pickup
              token.
            </p>
          </div>
        ) : (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-orange-50 border border-orange-200">
              <span className="text-xs font-bold text-slate-700">Payable Amount</span>
              <span className="text-2xl font-extrabold text-orange-600">₹{amount}</span>
            </div>

            <DynamicUpiQrCode upiUri={upiUri} amount={amount} />

            <div>
              <p className="text-xs font-bold text-slate-700 mb-2">
                Or Pay Directly Using UPI App
              </p>
              <div className="grid grid-cols-4 gap-2">
                {UPI_APPS.map((app) => {
                  const selected = selectedApp === app.id && !customUpiId.trim();
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setSelectedApp(app.id);
                        setCustomUpiId('');
                        setUpiError('');
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        selected
                          ? `${app.accent} border-transparent shadow-md scale-[1.03]`
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {app.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Custom UPI ID (Optional)
              </label>
              <input
                type="text"
                value={customUpiId}
                onChange={(e) => {
                  setCustomUpiId(e.target.value);
                  setUpiError('');
                }}
                placeholder="e.g. student@okicici or 9876543210@ybl"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-orange-500 outline-none text-xs font-medium"
              />
              {upiError && (
                <p className="text-[11px] font-semibold text-red-600 mt-1">{upiError}</p>
              )}
            </div>

            <button
              type="button"
              onClick={handlePayNow}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <QrCodeIcon className="w-4 h-4" />
              <span>Pay ₹{amount} &amp; Generate Token</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
