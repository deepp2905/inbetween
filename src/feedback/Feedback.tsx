import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './feedback.css';

// Submissions are emailed through Web3Forms. The access key maps to the inbox
// it was created for, so no address lives in the code. Set it in .env.local and in Vercel.
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY as string | undefined;

// Set to false to play the full flow without emailing (useful while designing).
const SEND_EMAIL = true;

// Timings for the in-place thanks: typed text leaves, thanks holds, placeholder returns.
const OUT_MS = 200;
const HOLD_MS = 1600;

type Status = 'idle' | 'sending' | 'thanks' | 'error';

// QR code for https://x.com/deepp2905, generated once (qrcode, level M), drawn as dots with
// rounded corner squares, and inlined so the page needs no QR dependency. To change the link, regenerate the path.
function XQrCode() {
  return (
    <svg
      className="fb-qr"
      viewBox="0 0 25 25"
      role="img"
      aria-label="QR code linking to Deep Patel on X, x.com/deepp2905"
    >
      <path fill="currentColor" fillRule="evenodd" d="M12 0.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 0.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 0.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 1.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 1.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 1.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 2.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 2.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 2.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 2.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 2.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M13 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 3.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 4.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 4.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 4.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 4.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 4.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 5.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 5.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 5.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 5.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 5.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M2 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 9.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 9.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 9.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 9.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 9.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M1 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M7 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 11.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M2 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M7 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 13.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M2 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M7 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 14.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M0 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M3 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M4 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M5 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M7 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M13 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 16.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 17.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M13 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 18.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 19.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M10 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 20.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M14 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M18 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 21.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M9 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 22.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M15 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M16 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 23.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M11 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M19 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M20 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M21 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M22 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M23 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M24 24.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M2 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-3a2 2 0 0 1 -2 -2v-3a2 2 0 0 1 2 -2zM2.3 1h2.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1 -1.3 1.3h-2.4a1.3 1.3 0 0 1 -1.3 -1.3v-2.4a1.3 1.3 0 0 1 1.3 -1.3zM2.9 2h1.2a0.9 0.9 0 0 1 0.9 0.9v1.2a0.9 0.9 0 0 1 -0.9 0.9h-1.2a0.9 0.9 0 0 1 -0.9 -0.9v-1.2a0.9 0.9 0 0 1 0.9 -0.9zM20 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-3a2 2 0 0 1 -2 -2v-3a2 2 0 0 1 2 -2zM20.3 1h2.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1 -1.3 1.3h-2.4a1.3 1.3 0 0 1 -1.3 -1.3v-2.4a1.3 1.3 0 0 1 1.3 -1.3zM20.9 2h1.2a0.9 0.9 0 0 1 0.9 0.9v1.2a0.9 0.9 0 0 1 -0.9 0.9h-1.2a0.9 0.9 0 0 1 -0.9 -0.9v-1.2a0.9 0.9 0 0 1 0.9 -0.9zM2 18h3a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-3a2 2 0 0 1 -2 -2v-3a2 2 0 0 1 2 -2zM2.3 19h2.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1 -1.3 1.3h-2.4a1.3 1.3 0 0 1 -1.3 -1.3v-2.4a1.3 1.3 0 0 1 1.3 -1.3zM2.9 20h1.2a0.9 0.9 0 0 1 0.9 0.9v1.2a0.9 0.9 0 0 1 -0.9 0.9h-1.2a0.9 0.9 0 0 1 -0.9 -0.9v-1.2a0.9 0.9 0 0 1 0.9 -0.9z" />
    </svg>
  );
}

async function deliver(message: string) {
  if (!SEND_EMAIL) {
    await new Promise(r => setTimeout(r, 350));
    return;
  }
  if (!ACCESS_KEY) throw new Error('VITE_WEB3FORMS_KEY is not set');
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: ACCESS_KEY,
      subject: 'New feedback from inbetween',
      from_name: 'inbetween feedback',
      message,
      page: window.location.href,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error(data.message || `HTTP ${res.status}`);
}

export function Feedback() {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const ref = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Grow with the text so the field never scrolls inside itself.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const message = value.trim();
  const thanking = status === 'thanks';

  async function send() {
    if (!message || status === 'sending' || thanking) return;
    setStatus('sending');
    try {
      await deliver(message);
      setStatus('thanks');
      // Clear only once the typed text has faded, so it never visibly snaps away.
      timers.current.push(window.setTimeout(() => setValue(''), OUT_MS));
      timers.current.push(window.setTimeout(() => {
        setStatus('idle');
        ref.current?.focus();
      }, OUT_MS + HOLD_MS));
    } catch (err) {
      console.error('Feedback failed to send', err);
      setStatus('error');
    }
  }

  return (
    <main className="fb">
      <label className="fb-question" htmlFor="fb-input">Any feedback or suggestions?</label>
      <div className="fb-stage" data-state={thanking ? 'thanks' : 'idle'}>
        <textarea
          id="fb-input"
          ref={ref}
          className="fb-input"
          rows={1}
          placeholder="Start typing"
          autoFocus
          spellCheck
          readOnly={thanking}
          value={value}
          onChange={e => {
            setValue(e.target.value);
            if (status === 'error') setStatus('idle');
          }}
        />
        <p className="fb-thanks" aria-hidden={!thanking}>Thank you.</p>
      </div>
      <p className="fb-sr" role="status">{thanking ? 'Thanks, your feedback was sent.' : ''}</p>
      <div className="fb-actions">
        {message && !thanking ? (
          <button type="button" className="fb-send" onClick={send} disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send'}
          </button>
        ) : null}
        {status === 'error' ? <p className="fb-note">Couldn't send that. Try again in a moment.</p> : null}
      </div>
      <footer className="fb-social">
        <XQrCode />
        <p className="fb-social-label">Find me on 𝕏</p>
      </footer>
    </main>
  );
}
