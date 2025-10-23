import React, { useState, useEffect } from 'react';
import { Check, Clock, AlertCircle, Copy, CheckCircle } from 'lucide-react';

export default function UPIPaymentFlow() {
  const [orderId, setOrderId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('pending'); // pending, initiated, success, failed
  const [upiLink, setUpiLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);

  // Order details
  const orderDetails = {
    items: [
      { name: 'Test Product', quantity: 1, price: 1.00 }
    ],
    subtotal: 1.00,
    tax: 0.00,
    total: 1.00
  };

  // UPI details - Replace with your actual UPI ID
  const upiDetails = {
    pa: 'test@paytm', // Replace with your UPI ID
    pn: 'Test Merchant',
    cu: 'INR'
  };

  useEffect(() => {
    // Generate unique order ID on component mount
    const newOrderId = `ORD${Date.now()}`;
    setOrderId(newOrderId);
    
    // Load payment status from storage
    loadPaymentStatus(newOrderId);
  }, []);

  useEffect(() => {
    let interval;
    if (paymentStatus === 'initiated') {
      interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [paymentStatus]);

  const loadPaymentStatus = async (oid) => {
    try {
      const result = await window.storage.get(`payment:${oid}`);
      if (result) {
        const data = JSON.parse(result.value);
        setPaymentStatus(data.status);
        if (data.upiLink) setUpiLink(data.upiLink);
      }
    } catch (error) {
      console.log('No existing payment found');
    }
  };

  const savePaymentStatus = async (status, link = '') => {
    try {
      await window.storage.set(`payment:${orderId}`, JSON.stringify({
        status,
        upiLink: link,
        timestamp: Date.now(),
        orderId
      }));
    } catch (error) {
      console.error('Failed to save payment status:', error);
    }
  };

  const generateUPILink = () => {
    const amount = orderDetails.total.toFixed(2);
    const tn = `Payment for ${orderId}`;
    
    // Generate UPI deep link
    const link = `upi://pay?pa=${upiDetails.pa}&pn=${encodeURIComponent(upiDetails.pn)}&am=${amount}&cu=${upiDetails.cu}&tn=${encodeURIComponent(tn)}`;
    
    setUpiLink(link);
    setPaymentStatus('initiated');
    setTimer(0);
    savePaymentStatus('initiated', link);
    
    // Try to open UPI app
    window.location.href = link;
    
    // Show instructions after a delay
    setTimeout(() => setShowInstructions(true), 2000);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(upiLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const confirmPayment = async () => {
    // Simulate payment confirmation
    setPaymentStatus('success');
    await savePaymentStatus('success', upiLink);
  };

  const cancelPayment = async () => {
    setPaymentStatus('failed');
    await savePaymentStatus('failed', upiLink);
  };

  const resetPayment = async () => {
    const newOrderId = `ORD${Date.now()}`;
    setOrderId(newOrderId);
    setPaymentStatus('pending');
    setUpiLink('');
    setTimer(0);
    setShowInstructions(false);
    try {
      await window.storage.delete(`payment:${orderId}`);
    } catch (error) {
      console.error('Failed to delete payment:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">UPI Payment System</h1>
          <p className="text-gray-600">Secure payment processing via UPI</p>
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Order Summary</h2>
          <div className="space-y-3">
            {orderDetails.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-800">{item.name}</p>
                  <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                </div>
                <p className="font-semibold text-gray-800">₹{item.price.toFixed(2)}</p>
              </div>
            ))}
            
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>₹{orderDetails.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax</span>
                <span>₹{orderDetails.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-gray-800 pt-2 border-t">
                <span>Total</span>
                <span>₹{orderDetails.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">Order ID: <span className="font-mono font-semibold">{orderId}</span></p>
          </div>
        </div>

        {/* Payment Status */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Payment Status</h2>
          
          {paymentStatus === 'pending' && (
            <div className="text-center py-8">
              <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-6">Ready to accept payment</p>
              <button
                onClick={generateUPILink}
                className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-lg"
              >
                Pay ₹{orderDetails.total.toFixed(2)} via UPI
              </button>
            </div>
          )}

          {paymentStatus === 'initiated' && (
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-3 text-blue-600">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="font-semibold">Payment Initiated</span>
              </div>
              
              <div className="text-center text-gray-600">
                <p className="mb-2">Time elapsed: {formatTime(timer)}</p>
                <p className="text-sm">Complete the payment in your UPI app</p>
              </div>

              {showInstructions && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-gray-700 mb-3">
                    <strong>If the UPI app didn't open:</strong>
                  </p>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={upiLink}
                      readOnly
                      className="flex-1 text-xs p-2 border rounded bg-white"
                    />
                    <button
                      onClick={copyToClipboard}
                      className="p-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      {copied ? <CheckCircle className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">Copy and paste this link in your UPI app</p>
                </div>
              )}

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={confirmPayment}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                >
                  I've Completed Payment
                </button>
                <button
                  onClick={cancelPayment}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors"
                >
                  Cancel Payment
                </button>
              </div>
            </div>
          )}

          {paymentStatus === 'success' && (
            <div className="text-center py-8">
              <div className="bg-green-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <Check className="w-12 h-12 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-green-600 mb-2">Payment Successful!</h3>
              <p className="text-gray-600 mb-6">Your payment has been confirmed</p>
              <button
                onClick={resetPayment}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
              >
                New Payment
              </button>
            </div>
          )}

          {paymentStatus === 'failed' && (
            <div className="text-center py-8">
              <div className="bg-red-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-12 h-12 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-red-600 mb-2">Payment Failed</h3>
              <p className="text-gray-600 mb-6">The payment was not completed</p>
              <button
                onClick={resetPayment}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* Technical Details */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">How It Works</h2>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-start space-x-2">
              <span className="font-bold text-indigo-600">1.</span>
              <span>Click "Pay via UPI" to generate a UPI deep link</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="font-bold text-indigo-600">2.</span>
              <span>Your UPI app (GPay, PhonePe, Paytm, etc.) will open automatically</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="font-bold text-indigo-600">3.</span>
              <span>Complete the payment in your UPI app</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="font-bold text-indigo-600">4.</span>
              <span>Return here and click "I've Completed Payment" to confirm</span>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-xs font-semibold text-gray-700 mb-2">UPI Link Format:</p>
            <code className="text-xs text-gray-600 break-all">
              upi://pay?pa={upiDetails.pa}&pn={upiDetails.pn}&am=1.00&cu=INR&tn=Order_ID
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}