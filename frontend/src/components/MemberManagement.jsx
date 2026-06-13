import React, { useState, useEffect } from 'react';
import { Search, Plus, QrCode, CreditCard, CheckCircle, AlertCircle, X, Download, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getMembers, addMember, addSubscription, getMember } from '../utils/api';

export default function MemberManagement() {
  const [members, setMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  // Form states
  const [newMember, setNewMember] = useState({
    name: '',
    phone: '',
    email: '',
    addPlan: false,
    plan_name: 'Monthly Basic',
    duration_months: '1',
    price: '300'
  });

  const [renewPlan, setRenewPlan] = useState({
    plan_name: 'Monthly Basic',
    duration_months: '1',
    price: '300',
    start_date: new Date().toISOString().split('T')[0]
  });

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const data = await getMembers();
      setMembers(data);
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!newMember.name || !newMember.phone) return;

    const payload = {
      name: newMember.name,
      phone: newMember.phone,
      email: newMember.email || null,
      initialSubscription: newMember.addPlan ? {
        plan_name: newMember.plan_name,
        duration_months: newMember.duration_months,
        price: parseFloat(newMember.price) || 0
      } : null
    };

    try {
      await addMember(payload);
      setIsRegisterOpen(false);
      // Reset form
      setNewMember({
        name: '',
        phone: '',
        email: '',
        addPlan: false,
        plan_name: 'Monthly Basic',
        duration_months: '1',
        price: '300'
      });
      fetchMembers();
    } catch (err) {
      alert(err.message || 'Error registering member');
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMember) return;

    try {
      await addSubscription(selectedMember.id, {
        plan_name: renewPlan.plan_name,
        duration_months: renewPlan.duration_months,
        price: parseFloat(renewPlan.price) || 0,
        start_date: renewPlan.start_date
      });
      setIsRenewOpen(false);
      fetchMembers();
    } catch (err) {
      alert('Failed to renew subscription');
    }
  };

  const handleOpenQrModal = (member) => {
    setSelectedMember(member);
    setIsQrOpen(true);
  };

  const handleOpenRenewModal = (member) => {
    setSelectedMember(member);
    setIsRenewOpen(true);
  };

  // Helper to print membership card
  const handlePrintCard = (member) => {
    const printWindow = window.open('', '_blank', 'width=600,height=400');
    
    // Generate HTML for card printing
    const htmlContent = `
      <html>
        <head>
          <title>Print Membership Card - ${member.name}</title>
          <style>
            body {
              font-family: 'Outfit', sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background-color: #f1f5f9;
            }
            .card-container {
              width: 380px;
              height: 220px;
              background: linear-gradient(135deg, #111827, #1e293b);
              border-radius: 12px;
              color: white;
              padding: 20px;
              box-shadow: 0 4px 15px rgba(0,0,0,0.25);
              display: flex;
              justify-content: space-between;
              box-sizing: border-box;
              position: relative;
              border: 2px solid #10b981;
            }
            .card-info {
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              height: 100%;
            }
            .gym-name {
              font-size: 1.25rem;
              font-weight: bold;
              color: #10b981;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .member-name {
              font-size: 1.1rem;
              font-weight: 600;
              margin-top: 15px;
            }
            .member-id {
              font-size: 0.85rem;
              color: #94a3b8;
              font-family: monospace;
            }
            .card-footer {
              font-size: 0.75rem;
              color: #64748b;
            }
            .qr-wrapper {
              display: flex;
              align-items: center;
              justify-content: center;
              background-color: white;
              padding: 8px;
              border-radius: 8px;
              align-self: center;
              width: 100px;
              height: 100px;
            }
          </style>
        </head>
        <body>
          <div class="card-container">
            <div class="card-info">
              <div class="gym-name">POWER GYM</div>
              <div>
                <div class="member-name">${member.name}</div>
                <div class="member-id">ID: ${member.id}</div>
              </div>
              <div class="card-footer">Expires: ${member.end_date || 'N/A'}</div>
            </div>
            <div class="qr-wrapper" id="qr-code"></div>
          </div>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
          <script>
            new QRCode(document.getElementById("qr-code"), {
              text: "${member.id}",
              width: 100,
              height: 100,
              colorDark : "#000000",
              colorLight : "#ffffff",
              correctLevel : QRCode.CorrectLevel.H
            });
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const filteredMembers = members.filter(member => 
    member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.phone.includes(searchQuery) ||
    member.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (member) => {
    if (!member.plan_name) {
      return <span className="badge badge-warning">No Plan</span>;
    }
    const today = new Date().toISOString().split('T')[0];
    if (member.sub_status === 'Active' && member.end_date >= today) {
      return <span className="badge badge-success">Active</span>;
    } else {
      return <span className="badge badge-danger">Expired</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header bar */}
      <div className="flex justify-between align-center" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '13px', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search name, phone, or ID..." 
            className="form-input" 
            style={{ paddingLeft: '40px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <button className="btn btn-primary" onClick={() => setIsRegisterOpen(true)}>
          <Plus size={18} /> Register New Member
        </button>
      </div>

      {/* Members Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>Loading Members List...</div>
        ) : filteredMembers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No members found.
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Current Plan</th>
                  <th>Expiration Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((member) => (
                  <tr key={member.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{member.id}</td>
                    <td style={{ fontWeight: 600 }}>{member.name}</td>
                    <td>{member.phone}</td>
                    <td>{member.plan_name || 'N/A'}</td>
                    <td>{member.end_date || 'N/A'}</td>
                    <td>{getStatusBadge(member)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex gap-1" style={{ justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-secondary btn-icon" 
                          style={{ padding: '0.4rem' }}
                          title="View QR Code"
                          onClick={() => handleOpenQrModal(member)}
                        >
                          <QrCode size={16} />
                        </button>
                        <button 
                          className="btn btn-secondary btn-icon" 
                          style={{ padding: '0.4rem' }}
                          title="Renew/Buy Subscription"
                          onClick={() => handleOpenRenewModal(member)}
                        >
                          <CreditCard size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 1: Register Member */}
      {isRegisterOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex justify-between align-center" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Register New Member</h2>
              <button 
                onClick={() => setIsRegisterOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="e.g. John Doe"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input 
                    type="tel" 
                    className="form-input" 
                    required
                    placeholder="e.g. +20101234567"
                    value={newMember.phone}
                    onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    placeholder="e.g. client@email.com"
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
                <label className="flex align-center gap-1" style={{ cursor: 'pointer', fontWeight: 600 }}>
                  <input 
                    type="checkbox" 
                    checked={newMember.addPlan}
                    onChange={(e) => setNewMember({ ...newMember, addPlan: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--color-brand)' }}
                  />
                  Add Initial Subscription Plan Now
                </label>
              </div>

              {newMember.addPlan && (
                <div style={{ padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                  <div className="form-group">
                    <label className="form-label">Plan Name</label>
                    <select 
                      className="form-input"
                      value={newMember.plan_name}
                      onChange={(e) => setNewMember({ ...newMember, plan_name: e.target.value })}
                    >
                      <option value="Monthly Basic">Monthly Basic</option>
                      <option value="3-Months Standard">3-Months Standard</option>
                      <option value="6-Months Golden">6-Months Golden</option>
                      <option value="12-Months Platinum">12-Months Platinum</option>
                      <option value="VIP PT (Personal Trainer)">VIP PT (Personal Trainer)</option>
                    </select>
                  </div>

                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Duration (Months)</label>
                      <select 
                        className="form-input"
                        value={newMember.duration_months}
                        onChange={(e) => {
                          const months = e.target.value;
                          let price = '300';
                          if (months === '3') price = '800';
                          if (months === '6') price = '1500';
                          if (months === '12') price = '2800';
                          setNewMember({ ...newMember, duration_months: months, price });
                        }}
                      >
                        <option value="1">1 Month</option>
                        <option value="3">3 Months</option>
                        <option value="6">6 Months</option>
                        <option value="12">12 Months</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Price (EGP)</label>
                      <input 
                        type="number" 
                        className="form-input"
                        value={newMember.price}
                        onChange={(e) => setNewMember({ ...newMember, price: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between" style={{ gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary w-full" onClick={() => setIsRegisterOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary w-full">
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Renew Subscription */}
      {isRenewOpen && selectedMember && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex justify-between align-center" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Renew Subscription</h2>
              <button 
                onClick={() => setIsRenewOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontSize: '0.95rem' }}>Buying subscription for: <strong>{selectedMember.name}</strong></p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID: {selectedMember.id}</p>
            </div>

            <form onSubmit={handleRenewSubmit}>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <select 
                  className="form-input"
                  value={renewPlan.plan_name}
                  onChange={(e) => setRenewPlan({ ...renewPlan, plan_name: e.target.value })}
                >
                  <option value="Monthly Basic">Monthly Basic</option>
                  <option value="3-Months Standard">3-Months Standard</option>
                  <option value="6-Months Golden">6-Months Golden</option>
                  <option value="12-Months Platinum">12-Months Platinum</option>
                  <option value="VIP PT (Personal Trainer)">VIP PT (Personal Trainer)</option>
                </select>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Duration (Months)</label>
                  <select 
                    className="form-input"
                    value={renewPlan.duration_months}
                    onChange={(e) => {
                      const months = e.target.value;
                      let price = '300';
                      if (months === '3') price = '800';
                      if (months === '6') price = '1500';
                      if (months === '12') price = '2800';
                      setRenewPlan({ ...renewPlan, duration_months: months, price });
                    }}
                  >
                    <option value="1">1 Month</option>
                    <option value="3">3 Months</option>
                    <option value="6">6 Months</option>
                    <option value="12">12 Months</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Price (EGP)</label>
                  <input 
                    type="number" 
                    className="form-input"
                    value={renewPlan.price}
                    onChange={(e) => setRenewPlan({ ...renewPlan, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input 
                  type="date" 
                  className="form-input"
                  value={renewPlan.start_date}
                  onChange={(e) => setRenewPlan({ ...renewPlan, start_date: e.target.value })}
                />
              </div>

              <div className="flex justify-between" style={{ gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary w-full" onClick={() => setIsRenewOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary w-full">
                  Activate Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: View QR Card */}
      {isQrOpen && selectedMember && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="flex justify-between align-center" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Membership QR Card</h2>
              <button 
                onClick={() => setIsQrOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="qr-modal-body">
              {/* Virtual ID Card mockup */}
              <div 
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #1e1e24, #121216)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-brand)', trackingLetter: '1px' }}>POWER GYM</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, marginTop: '15px' }}>{selectedMember.name}</div>
                    <div style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>ID: {selectedMember.id}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '15px' }}>
                    Expires: {selectedMember.end_date || 'N/A'}
                  </div>
                </div>
                
                <div style={{ backgroundColor: 'white', padding: '0.5rem', borderRadius: '8px', display: 'flex', alignItems: 'center' }}>
                  <QRCodeSVG value={selectedMember.id} size={90} level="H" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', width: '100%', marginTop: '0.5rem' }}>
                <button className="btn btn-secondary w-full" onClick={() => handlePrintCard(selectedMember)}>
                  <Printer size={16} /> Print Card
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
