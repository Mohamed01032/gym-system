import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, AlertCircle, Scan, ArrowRight, MessageSquare, ShieldAlert, Navigation } from 'lucide-react';
import { getDashboardStats, getRecentAttendance, getWhatsappLogs } from '../utils/api';

export default function Dashboard({ setActiveTab, role }) {
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeSubscriptions: 0,
    expiredSubscriptions: 0,
    todayScans: 0,
    branchBreakdown: { Maadi: 0, Zamalek: 0, Tagamoa: 0 }
  });
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [whatsappLogs, setWhatsappLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, attendanceRes, waRes] = await Promise.all([
        getDashboardStats(selectedBranch),
        getRecentAttendance(),
        getWhatsappLogs()
      ]);
      setStats(statsRes);
      setRecentAttendance(attendanceRes);
      setWhatsappLogs(waRes);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 8000); // refresh every 8 seconds
    return () => clearInterval(interval);
  }, [selectedBranch]);

  const formatTime = (timeStr) => {
    try {
      const date = new Date(timeStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return timeStr;
    }
  };

  const getPercentage = (value) => {
    const maxVal = Math.max(...Object.values(stats.branchBreakdown), 1);
    return `${(value / maxVal) * 100}%`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Branch Selector and Header */}
      <div className="flex justify-between align-center" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Real-time Statistics</h2>
        
        <div className="flex align-center gap-2">
          <label style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Filter by Branch:
          </label>
          <select 
            className="form-input" 
            style={{ width: '180px', padding: '0.4rem 0.8rem' }}
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="All">All Branches</option>
            <option value="Maadi">Maadi Branch</option>
            <option value="Zamalek">Zamalek Branch</option>
            <option value="Tagamoa">Tagamoa Branch</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-info">
            <h3>Total Members</h3>
            <div className="stat-value">{stats.totalMembers}</div>
          </div>
          <div className="stat-icon-wrapper">
            <Users size={24} />
          </div>
        </div>

        {/* Active Subscriptions Card (Locked for Receptionists) */}
        <div className={`card stat-card ${role === 'receptionist' ? 'receptionist-locked' : ''}`}>
          {role === 'receptionist' && (
            <div className="receptionist-locked-overlay">
              <ShieldAlert size={20} style={{ color: 'var(--color-accent)' }} />
              <span>Restricted View</span>
            </div>
          )}
          <div className="stat-info" style={{ filter: role === 'receptionist' ? 'blur(4px)' : 'none' }}>
            <h3>Active Subscriptions</h3>
            <div className="stat-value" style={{ color: 'var(--color-brand)' }}>
              {stats.activeSubscriptions}
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: 'var(--color-brand)', backgroundColor: 'var(--color-brand-glow)', filter: role === 'receptionist' ? 'blur(4px)' : 'none' }}>
            <CheckCircle size={24} />
          </div>
        </div>

        {/* Expired Subscriptions Card (Locked for Receptionists) */}
        <div className={`card stat-card ${role === 'receptionist' ? 'receptionist-locked' : ''}`}>
          {role === 'receptionist' && (
            <div className="receptionist-locked-overlay">
              <ShieldAlert size={20} style={{ color: 'var(--color-accent)' }} />
              <span>Restricted View</span>
            </div>
          )}
          <div className="stat-info" style={{ filter: role === 'receptionist' ? 'blur(4px)' : 'none' }}>
            <h3>Expired Subscriptions</h3>
            <div className="stat-value" style={{ color: 'var(--color-danger)' }}>
              {stats.expiredSubscriptions}
            </div>
          </div>
          <div className="stat-icon-wrapper accent" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(239, 68, 68, 0.1)', filter: role === 'receptionist' ? 'blur(4px)' : 'none' }}>
            <AlertCircle size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-info">
            <h3>Today's Check-ins</h3>
            <div className="stat-value" style={{ color: 'var(--color-accent)' }}>
              {stats.todayScans}
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: 'var(--color-accent)', backgroundColor: 'rgba(249, 115, 22, 0.1)' }}>
            <Scan size={24} />
          </div>
        </div>
      </div>

      {/* Main Grid: Live Feed & Brand Analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        
        {/* Left Column: Recent Check-ins */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="flex justify-between align-center">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Live Check-in Feed</h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-brand)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Navigation size={12} /> Showing: {selectedBranch === 'All' ? 'All Branches' : `${selectedBranch} Branch`}
            </span>
          </div>

          {recentAttendance.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <Users size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <p>No check-ins logged for this branch selection.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Phone</th>
                    <th>Branch</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Gate Details</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance
                    .filter(log => selectedBranch === 'All' || log.branch === selectedBranch)
                    .map((log) => (
                      <tr key={log.id}>
                        <td style={{ fontWeight: 600 }}>{log.member_name}</td>
                        <td>{log.member_phone}</td>
                        <td style={{ fontSize: '0.9rem' }}>
                          <span style={{ padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                            {log.branch || 'Maadi'}
                          </span>
                        </td>
                        <td>{formatTime(log.check_in_time)}</td>
                        <td>
                          <span className={`badge ${log.status === 'Allowed' ? 'badge-success' : 'badge-danger'}`}>
                            {log.status === 'Allowed' ? 'Allowed' : 'Denied'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{log.notes}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: WhatsApp Logger & Branch Breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Branch Analytics breakdown */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Branch Attendance (Today)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {Object.entries(stats.branchBreakdown).map(([branchName, count]) => (
                <div key={branchName} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div className="flex justify-between" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    <span>{branchName} Branch</span>
                    <span>{count} check-ins</span>
                  </div>
                  {/* Custom progress bar */}
                  <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div 
                      style={{ 
                        width: getPercentage(count), 
                        height: '100%', 
                        backgroundColor: 'var(--color-brand)', 
                        borderRadius: '4px',
                        transition: 'width 0.5s ease-out'
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Simulated WhatsApp Alerts Dispatch Feed */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={18} style={{ color: 'var(--color-brand)' }} /> WhatsApp Dispatch Logs
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
              Simulating brand messaging dispatch logs to client phones.
            </p>

            {whatsappLogs.length === 0 ? (
              <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No messages sent yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {whatsappLogs.map(log => (
                  <div 
                    key={log.id} 
                    style={{ 
                      padding: '0.75rem', 
                      backgroundColor: 'rgba(16, 185, 129, 0.04)', 
                      border: '1px solid rgba(16, 185, 129, 0.15)', 
                      borderRadius: '12px',
                      fontSize: '0.85rem'
                    }}
                  >
                    <div className="flex justify-between align-center" style={{ marginBottom: '0.25rem', fontWeight: 700, color: 'var(--color-brand)' }}>
                      <span>{log.member_name} ({log.phone})</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                        {formatTime(log.sent_time)}
                      </span>
                    </div>
                    <div style={{ color: 'var(--text-primary)', direction: 'rtl', textAlign: 'right', fontFamily: 'Cairo, sans-serif', fontSize: '0.8rem', lineHeight: '1.4' }}>
                      {log.message}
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
