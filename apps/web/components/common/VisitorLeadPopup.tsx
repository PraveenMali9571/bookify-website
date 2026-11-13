'use client';

import React, { useState, useEffect } from 'react';
import { ClayModal } from '../ui/ClayModal';
import { ClayInput } from '../ui/ClayInput';
import { ClaySelect } from '../ui/ClaySelect';
import { ClayButton } from '../ui/ClayButton';
import { submitVisitorLead } from '../../lib/api';

export const VisitorLeadPopup: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [customerType, setCustomerType] = useState('INDIVIDUAL');
  const [shippingRequirement, setShippingRequirement] = useState('');
  const [consent, setConsent] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Avoid showing repeatedly in the same session
    const hasSeen = sessionStorage.getItem('bookify_visitor_popup_seen');
    if (!hasSeen) {
      const timer = setTimeout(() => {
        setIsOpen(true);
        sessionStorage.setItem('bookify_visitor_popup_seen', 'true');
      }, 7000); // Trigger after 7 seconds of browsing
      return () => clearTimeout(timer);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || mobile.length !== 10) {
      setError('Please provide your name and valid 10-digit mobile number');
      return;
    }
    if (!consent) {
      setError('Please grant consent to contact you regarding your shipping inquiry');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await submitVisitorLead({
        name,
        mobile,
        customerType,
        shippingRequirement,
        contactConsent: consent,
        pageVisited: typeof window !== 'undefined' ? window.location.pathname : '/',
      });
      setSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
      }, 2500);
    } catch (err: any) {
      setError(err.message || 'Could not submit your inquiry. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <ClayModal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      title="Welcome to Bookify Logistics!"
      maxWidth="md"
    >
      {submitted ? (
        <div className="py-6 text-center space-y-2">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
            ✓
          </div>
          <h4 className="text-lg font-bold text-bookify-maroon">Thank You, {name}!</h4>
          <p className="text-sm text-bookify-brown">
            Our Udaipur logistics team has received your requirement and will connect with you soon.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-stone-600">
            Need reliable parcel shipping or doorstep pickup in Udaipur? Share your requirement for instant coordination.
          </p>

          {error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg font-medium">{error}</p>}

          <ClayInput
            label="Your Name *"
            placeholder="e.g. Ramesh Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <ClayInput
            label="Mobile Number (10 Digits) *"
            type="tel"
            maxLength={10}
            placeholder="e.g. 9876543210"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
            required
          />

          <ClaySelect
            label="You Are *"
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value)}
            options={[
              { value: 'INDIVIDUAL', label: 'Individual / Personal Sender' },
              { value: 'SHOP', label: 'Retail Shop / Local Merchant' },
              { value: 'ONLINE_SELLER', label: 'E-commerce Seller' },
              { value: 'BUSINESS', label: 'Commercial Business' },
            ]}
          />

          <ClayInput
            label="Shipping Requirement"
            placeholder="e.g. Daily parcel dispatches from Udaipur or document courier"
            value={shippingRequirement}
            onChange={(e) => setShippingRequirement(e.target.value)}
          />

          <label className="flex items-start space-x-2 text-xs text-stone-600 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded text-bookify-maroon focus:ring-bookify-maroon"
            />
            <span>I agree to be contacted by Bookify regarding this logistics enquiry.</span>
          </label>

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-stone-400 hover:text-stone-600"
            >
              Skip for now
            </button>
            <ClayButton variant="primary" size="md" isLoading={isLoading}>
              Request Callback
            </ClayButton>
          </div>
        </form>
      )}
    </ClayModal>
  );
};

