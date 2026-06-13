import React, { useState, useEffect, useRef } from 'react';
import { Scan, Keyboard, ShieldCheck, ShieldAlert, Play, Square, Check, X, MessageSquare } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { scanAttendance } from '../utils/api';

export default function AttendanceScanner() {
  const [manualId, setManualId] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [sessionLogs, setSessionLogs] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  
  // Gate simulator states
  const [gateState, setGateState] = useState('standby'); // 'standby', 'allowed', 'denied'
  const [gateTimer, setGateTimer] = useState(5);
  const timerIntervalRef = useRef(null);
  const resetTimeoutRef = useRef(null);

  const html5QrcodeRef = useRef(null);
  const lastScannedIdRef = useRef('');
  const cooldownRef = useRef(false);

  // Play synthesized audio feedback
  const playSound = (isAllowed) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (isAllowed) {
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
        
        setTimeout(() => {
          const ctx2 = new AudioCtx();
          const osc2 = ctx2.createOscillator();
          const gain2 = ctx2.createGain();
          osc2.connect(gain2);
          gain2.connect(ctx2.destination);
          osc2.frequency.setValueAtTime(800, ctx2.currentTime);
          gain2.gain.setValueAtTime(0.08, ctx2.currentTime);
          osc2.start();
          osc2.stop(ctx2.currentTime + 0.15);
        }, 120);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch (e) {
      console.error('Audio feedback failed:', e);
    }
  };

  // Handle Turnstile animation & timer
  const triggerGateOpen = () => {
    // Clear previous timers
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);

    setGateState('allowed');
    setGateTimer(5);

    timerIntervalRef.current = setInterval(() => {
      setGateTimer(prev => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          setGateState('standby');
          return 5;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const triggerGateLock = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);

    setGateState('denied');
    resetTimeoutRef.current = setTimeout(() => {
      setGateState('standby');
    }, 3000); // Reset to standby after 3 seconds
  };

  const processCheckIn = async (memberId) => {
    if (!memberId) return;
    try {
      const result = await scanAttendance(memberId);
      
      setScanResult({
        success: result.allowed,
        member_name: result.member_name || 'Unknown',
        message: result.message || 'Error occurred',
        plan: result.plan_name || 'N/A',
        end_date: result.end_date || 'N/A',
        whatsappSim: result.whatsappSim,
        timestamp: new Date()
      });

      playSound(result.allowed);

      if (result.allowed) {
        triggerGateOpen();
      } else {
        triggerGateLock();
      }

      setSessionLogs(prev => [
        {
          id: Date.now(),
          member_id: memberId,
          name: result.member_name || 'Unknown',
          status: result.allowed ? 'Allowed' : 'Denied',
          time: new Date().toLocaleTimeString(),
          message: result.message
        },
        ...prev
      ]);
    } catch (err) {
      setScanResult({
        success: false,
        member_name: 'Database Error',
        message: err.message || 'System failed to verify ID.',
        timestamp: new Date()
      });
      playSound(false);
      triggerGateLock();
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    processCheckIn(manualId.trim().toUpperCase());
    setManualId('');
  };

  const startScanner = async () => {
    setIsScanning(true);
    setScanResult(null);
    lastScannedIdRef.current = '';

    setTimeout(() => {
      try {
        const html5Qrcode = new Html5Qrcode('qr-reader-container');
        html5QrcodeRef.current = html5Qrcode;

        html5Qrcode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 }
          },
          (qrText) => {
            const cleanId = qrText.trim().toUpperCase();
            
            if (cooldownRef.current && lastScannedIdRef.current === cleanId) {
              return;
            }

            cooldownRef.current = true;
            lastScannedIdRef.current = cleanId;
            setTimeout(() => {
              cooldownRef.current = false;
            }, 3000);

            processCheckIn(cleanId);
          },
          () => {}
        ).catch(err => {
          console.error('Error starting html5Qrcode:', err);
          setIsScanning(false);
        });
      } catch (err) {
        console.error('Webcam init error:', err);
        setIsScanning(false);
      }
    }, 100);
  };

  const stopScanner = async () => {
    if (html5QrcodeRef.current) {
      try {
        if (html5QrcodeRef.current.isScanning) {
          await html5QrcodeRef.current.stop();
        }
      } catch (err) {
        console.error('Failed to stop camera:', err);
      } finally {
        html5QrcodeRef.current = null;
        setIsScanning(false);
      }
    } else {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
        html5QrcodeRef.current.stop().catch(console.error);
      }
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="scan-container">
        
        {/* Left Side: Scan Interface & Gate Simulator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Scan size={20} className="text-brand" /> Check-in Scanner
            </h2>

            <div style={{ display: 'flex', gap: '1rem' }}>
              {!isScanning ? (
                <button className="btn btn-primary w-full" onClick={startScanner} style={{ padding: '1rem' }}>
                  <Play size={18} /> Turn ON Webcam Scanner
                </button>
              ) : (
                <button className="btn btn-secondary w-full" onClick={stopScanner} style={{ padding: '1rem', color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}>
                  <Square size={16} /> Turn OFF Scanner
                </button>
              )}
            </div>

            {/* Webcam Reader Target */}
            {isScanning && (
              <div 
                className={`scanner-video-box ${
                  scanResult 
                    ? (scanResult.success ? 'allowed' : 'denied') 
                    : ''
                }`}
              >
                <div className="scanner-overlay-line"></div>
                <div id="qr-reader-container" style={{ width: '100%', height: '100%' }}></div>
              </div>
            )}

            {/* Manual Input form */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Keyboard size={16} /> Manual Code Check-in
              </h3>
              <form onSubmit={handleManualSubmit} className="flex gap-1">
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Type ID (e.g. GYM-1001) & press Enter"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">Check-in</button>
              </form>
            </div>
          </div>

          {/* Interactive Turnstile Gate Visualizer */}
          <div className="gate-simulator">
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              Hardware Turnstile Gate Status (Simulation)
            </h3>
            
            <div className={`gate-visualizer ${gateState === 'allowed' ? 'allowed' : gateState === 'denied' ? 'denied' : ''}`}>
              <div className={`gate-indicator-light ${gateState === 'allowed' ? 'allowed' : gateState === 'denied' ? 'denied' : ''}`}></div>
              <div className={`gate-barriers ${gateState === 'allowed' ? 'spinning' : gateState === 'denied' ? 'vibrating' : ''}`}>
                <div className="turnstile-hub"></div>
                <div className="turnstile-arm-bar arm-0"></div>
                <div className="turnstile-arm-bar arm-120"></div>
                <div className="turnstile-arm-bar arm-240"></div>
              </div>
            </div>
            
            <div style={{ fontSize: '0.85rem', fontWeight: 800 }}>
              {gateState === 'allowed' && <span style={{ color: 'var(--color-success)', textTransform: 'uppercase' }}>🔓 ACCESS GRANTED - GATE OPEN ({gateTimer}s)</span>}
              {gateState === 'denied' && <span style={{ color: 'var(--color-danger)', textTransform: 'uppercase' }}>🔒 ACCESS DENIED - GATE LOCKED</span>}
              {gateState === 'standby' && <span style={{ color: 'var(--text-muted)', textTransform: 'uppercase' }}>🔒 STANDBY - GATE SECURED</span>}
            </div>
          </div>

        </div>

        {/* Right Side: Scan Output Result & Session History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Active Scan Result Alert */}
          {scanResult && (
            <div 
              className="card"
              style={{
                borderLeft: `6px solid ${scanResult.success ? 'var(--color-success)' : 'var(--color-danger)'}`,
                background: scanResult.success ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <div className="flex" style={{ gap: '1.25rem', alignItems: 'flex-start' }}>
                <div 
                  style={{
                    padding: '0.75rem',
                    borderRadius: '12px',
                    backgroundColor: scanResult.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    color: scanResult.success ? 'var(--color-success)' : 'var(--color-danger)'
                  }}
                >
                  {scanResult.success ? <ShieldCheck size={28} /> : <ShieldAlert size={28} />}
                </div>

                <div style={{ flexGrow: 1 }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    {scanResult.member_name}
                  </h2>
                  <p style={{ margin: '0.25rem 0', fontWeight: 600, color: scanResult.success ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {scanResult.message}
                  </p>
                  {scanResult.success && (
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                      <div><strong>Plan:</strong> {scanResult.plan}</div>
                      <div><strong>Expiration Date:</strong> {scanResult.end_date}</div>
                    </div>
                  )}
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Scanned at: {scanResult.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>

              {/* Simulated WhatsApp notification block */}
              {scanResult.whatsappSim && (
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-brand)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.25rem' }}>
                    <MessageSquare size={12} /> Simulated WhatsApp Dispatch Alert:
                  </div>
                  <div style={{ padding: '0.5rem 0.75rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-primary)', direction: 'rtl', textAlign: 'right', fontFamily: 'Cairo, sans-serif' }}>
                    {scanResult.whatsappSim}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Session Logs list */}
          <div className="card" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '300px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Scanner Session Logs</h2>
            {sessionLogs.length === 0 ? (
              <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)' }}>
                No scans recorded in this session.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '250px', overflowY: 'auto' }}>
                {sessionLogs.map(log => (
                  <div 
                    key={log.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px'
                    }}
                  >
                    <div>
                      <div className="flex align-center gap-1">
                        <span style={{ fontWeight: 700 }}>{log.name}</span>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>({log.member_id})</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.message}</div>
                    </div>
                    <div className="flex align-center gap-2">
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.time}</span>
                      <span 
                        style={{
                          padding: '0.2rem',
                          borderRadius: '50%',
                          backgroundColor: log.status === 'Allowed' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: log.status === 'Allowed' ? 'var(--color-success)' : 'var(--color-danger)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {log.status === 'Allowed' ? <Check size={14} /> : <X size={14} />}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
