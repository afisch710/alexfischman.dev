import React, { useEffect, useRef, useState } from 'react';

export default function PrivacyModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    // Default to enabled if no explicit choice has been made
    setAnalyticsEnabled(localStorage.getItem('cookie-consent') !== 'declined');

    const handleOpenModal = () => dialog.current?.showModal();
    window.addEventListener('openPrivacyModal', handleOpenModal);
    return () => window.removeEventListener('openPrivacyModal', handleOpenModal);
  }, []);

  const choose = (enabled: boolean) => {
    localStorage.setItem('cookie-consent', enabled ? 'accepted' : 'declined');
    setAnalyticsEnabled(enabled);
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      className="af-dialog"
      aria-labelledby="privacy-title"
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
    >
      <h2 id="privacy-title" className="af-h2">Privacy and analytics</h2>
      <p>This site uses Google Analytics to understand how visitors use it, which helps me improve it.</p>
      <p className="af-label">What I collect</p>
      <ul className="af-note">
        <li>Page views and navigation patterns</li>
        <li>Device and browser information</li>
        <li>General location, at country or city level</li>
      </ul>
      <p className="af-label">What I don&apos;t collect</p>
      <ul className="af-note">
        <li>Personal information such as your name or email</li>
        <li>Precise location</li>
        <li>Anything that identifies you personally</li>
      </ul>
      <p className="af-note">Asking for your location&apos;s sky on the home page sends your position, rounded to a tenth of a degree, or the place you type, to Smarter Weather to look up the weather, and this site keeps no record of it.</p>
      {analyticsEnabled !== null && (
        <p className="af-note">Analytics are {analyticsEnabled ? 'on' : 'off'}.</p>
      )}
      <div className="af-actions">
        <button type="button" className="af-pill" onClick={() => choose(true)}>Turn analytics on</button>
        <button type="button" className="af-more" onClick={() => choose(false)}>Turn analytics off</button>
        <button type="button" className="af-more" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  );
}
