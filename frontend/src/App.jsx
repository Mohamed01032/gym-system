import React, { useState } from 'react';
import { LayoutDashboard, Users, Scan, Dumbbell, Shield, Database } from 'lucide-react';
import Dashboard from './components/Dashboard';
import MemberManagement from './components/MemberManagement';
import AttendanceScanner from './components/AttendanceScanner';
import ThemeToggle from './components/ThemeToggle';
import { seedDemoData } from './utils/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [role, setRole] = useState('admin'); // 'admin' (Owner) or 'receptionist'
  const [seeding, setSeeding] = useState(false);

  const handleSeedData = async () => {
    try {
      setSeeding(true);
      const res = await seedDemoData();
      alert(res.message || 'Demo data loaded successfully!');
      window.location.reload(); // Reload to refresh all active views and stats
    } catch (err) {
      alert('Failed to load demo data: ' + err.message);
    } finally {
      setSeeding(false);
    }
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} role={role} />;
      case 'members':
        return <MemberManagement />;
      case 'scanner':
        return <AttendanceScanner />;
      default:
        return <Dashboard setActiveTab={setActiveTab} role={role} />;
    }
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Dashboard Overview';
      case 'members':
        return 'Member Registry';
      case 'scanner':
        return 'Check-in Gate';
      default:
        return 'Gym Management System';
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="logo-container">
            <Dumbbell size={28} className="text-brand" style={{ color: 'var(--color-brand)' }} />
            <span className="logo-text">POWER GYM</span>
          </div>

          <nav>
            <ul className="nav-links">
              <li>
                <div 
                  className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  <LayoutDashboard size={20} />
                  <span>Dashboard</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-link ${activeTab === 'members' ? 'active' : ''}`}
                  onClick={() => setActiveTab('members')}
                >
                  <Users size={20} />
                  <span>Members</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-link ${activeTab === 'scanner' ? 'active' : ''}`}
                  onClick={() => setActiveTab('scanner')}
                >
                  <Scan size={20} />
                  <span>Check-in Gate</span>
                </div>
              </li>
            </ul>
          </nav>
        </div>

        {/* Role switcher & theme toggle */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Shield size={12} /> SELECT USER ROLE (DEMO)
            </label>
            <select 
              className="form-input" 
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="admin">Owner / Admin</option>
              <option value="receptionist">Receptionist Desk</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {role === 'admin' ? 'Owner Portal' : 'Reception Gate'}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {role === 'admin' ? 'All Permissions' : 'Limited Entry Access'}
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="header-bar">
          <div>
            <h1 className="page-title">{getPageTitle()}</h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Manage gym registrations, billings, and check-ins.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              className="btn btn-secondary" 
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
              onClick={handleSeedData}
              disabled={seeding}
            >
              <Database size={16} /> 
              {seeding ? 'Seeding...' : 'Load Demo Data'}
            </button>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '0.35rem 0.75rem', borderRadius: '20px', backgroundColor: 'var(--bg-secondary)' }}>
              Brand Demo Mode
            </span>
          </div>
        </header>

        {renderActiveView()}
      </main>
    </div>
  );
}

export default App;
