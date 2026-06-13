const API_BASE = 'http://localhost:5000/api';

// ----------------------------------------------------
// LocalStorage Database Simulation (for GitHub Pages / Standalone Offline Demo)
// ----------------------------------------------------
const MOCK_DATA_KEY = 'gms_db_initialized';

function getLocalData(key, defaultVal = []) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultVal;
}

function setLocalData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function initializeLocalStorageMock() {
  if (localStorage.getItem(MOCK_DATA_KEY)) return;
  
  // Seed initial empty state
  setLocalData('gms_members', []);
  setLocalData('gms_attendance', []);
  setLocalData('gms_whatsapp', []);
  localStorage.setItem(MOCK_DATA_KEY, 'true');
}

initializeLocalStorageMock();

function mockSeedData() {
  const today = new Date().toISOString().split('T')[0];
  const dateObj = new Date();
  dateObj.setMonth(dateObj.getMonth() + 1);
  const activeEnd = dateObj.toISOString().split('T')[0];

  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 35);
  const pastStart = pastDate.toISOString().split('T')[0];

  const expiredDate = new Date();
  expiredDate.setDate(expiredDate.getDate() - 5);
  const expiredEnd = expiredDate.toISOString().split('T')[0];

  const mockMembers = [
    { id: 'GYM-1001', name: 'Ahmed Kamal', phone: '01011112222', email: 'ahmed.kamal@mail.com', branch: 'Maadi', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: today, end_date: activeEnd, sub_status: 'Active', price: 300 },
    { id: 'GYM-1002', name: 'Mohamed Ibrahim', phone: '01122223333', email: 'm.ibrahim@mail.com', branch: 'Maadi', created_at: new Date(), status: 'Active', plan_name: '3-Months Standard', start_date: pastStart, end_date: activeEnd, sub_status: 'Active', price: 800 },
    { id: 'GYM-1003', name: 'Sherif Aly', phone: '01233334444', email: 'sherif.aly@mail.com', branch: 'Maadi', created_at: new Date(), status: 'Active', plan_name: '12-Months Platinum', start_date: pastStart, end_date: activeEnd, sub_status: 'Active', price: 2800 },
    { id: 'GYM-1004', name: 'Hossam Hassan', phone: '01544445555', email: 'hossam.h@mail.com', branch: 'Maadi', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: pastStart, end_date: expiredEnd, sub_status: 'Expired', price: 300 },
    { id: 'GYM-1005', name: 'Nour El-Din', phone: '01055556666', email: 'nour.din@mail.com', branch: 'Maadi', created_at: new Date(), status: 'Active', plan_name: null, start_date: null, end_date: null, sub_status: 'No Subscription', price: 0 },
    { id: 'GYM-1006', name: 'Youssef Omar', phone: '01166667777', email: 'youssef@mail.com', branch: 'Zamalek', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: pastStart, end_date: activeEnd, sub_status: 'Active', price: 300 },
    { id: 'GYM-1007', name: 'Mostafa Mahmoud', phone: '01277778888', email: 'mostafa.m@mail.com', branch: 'Zamalek', created_at: new Date(), status: 'Active', plan_name: 'VIP PT (Personal Trainer)', start_date: today, end_date: activeEnd, sub_status: 'Active', price: 1500 },
    { id: 'GYM-1008', name: 'Karim Abdelaziz', phone: '01588889999', email: 'karim.a@mail.com', branch: 'Zamalek', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: pastStart, end_date: expiredEnd, sub_status: 'Expired', price: 300 },
    { id: 'GYM-1009', name: 'Tarek Sabry', phone: '01099990000', email: 'tarek@mail.com', branch: 'Zamalek', created_at: new Date(), status: 'Active', plan_name: '3-Months Standard', start_date: pastStart, end_date: expiredEnd, sub_status: 'Expired', price: 800 },
    { id: 'GYM-1010', name: 'Aly Ramzy', phone: '01100001111', email: 'aly.ramzy@mail.com', branch: 'Zamalek', created_at: new Date(), status: 'Active', plan_name: null, start_date: null, end_date: null, sub_status: 'No Subscription', price: 0 },
    { id: 'GYM-1011', name: 'Omar El-Shenawy', phone: '01211113333', email: 'shenawy@mail.com', branch: 'Tagamoa', created_at: new Date(), status: 'Active', plan_name: '6-Months Golden', start_date: pastStart, end_date: activeEnd, sub_status: 'Active', price: 1500 },
    { id: 'GYM-1012', name: 'Ziad Mansour', phone: '01522224444', email: 'ziad@mail.com', branch: 'Tagamoa', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: today, end_date: activeEnd, sub_status: 'Active', price: 300 },
    { id: 'GYM-1013', name: 'Hassan Riad', phone: '01033335555', email: 'h.riad@mail.com', branch: 'Tagamoa', created_at: new Date(), status: 'Active', plan_name: '3-Months Standard', start_date: pastStart, end_date: activeEnd, sub_status: 'Active', price: 800 },
    { id: 'GYM-1014', name: 'Seif Hegazi', phone: '01144446666', email: 'seif.h@mail.com', branch: 'Tagamoa', created_at: new Date(), status: 'Active', plan_name: 'Monthly Basic', start_date: pastStart, end_date: expiredEnd, sub_status: 'Expired', price: 300 },
    { id: 'GYM-1015', name: 'Mahmoud Saad', phone: '01255557777', email: 'm.saad@mail.com', branch: 'Tagamoa', created_at: new Date(), status: 'Active', plan_name: null, start_date: null, end_date: null, sub_status: 'No Subscription', price: 0 }
  ];

  setLocalData('gms_members', mockMembers);

  const mockAttendance = [
    { id: 1, member_id: 'GYM-1001', member_name: 'Ahmed Kamal', member_phone: '01011112222', check_in_time: new Date().toISOString(), status: 'Allowed', notes: 'Subscription: Monthly Basic', branch: 'Maadi' },
    { id: 2, member_id: 'GYM-1002', member_name: 'Mohamed Ibrahim', member_phone: '01122223333', check_in_time: new Date().toISOString(), status: 'Allowed', notes: 'Subscription: 3-Months Standard', branch: 'Maadi' },
    { id: 3, member_id: 'GYM-1006', member_name: 'Youssef Omar', member_phone: '01166667777', check_in_time: new Date().toISOString(), status: 'Allowed', notes: 'Subscription: Monthly Basic', branch: 'Zamalek' },
    { id: 4, member_id: 'GYM-1008', member_name: 'Karim Abdelaziz', member_phone: '01588889999', check_in_time: new Date().toISOString(), status: 'Denied', notes: `Subscription expired on ${expiredEnd}`, branch: 'Zamalek' },
    { id: 5, member_id: 'GYM-1011', member_name: 'Omar El-Shenawy', member_phone: '01211113333', check_in_time: new Date().toISOString(), status: 'Allowed', notes: 'Subscription: 6-Months Golden', branch: 'Tagamoa' }
  ];
  setLocalData('gms_attendance', mockAttendance);

  const mockWA = [
    { id: 1, member_name: 'Ahmed Kamal', phone: '01011112222', message: `دخول صالة التمرين: أهلاً بك يا Ahmed Kamal! تم تسجيل حضورك بنجاح في فرع Maadi. ينتهي اشتراكك في ${activeEnd}.`, sent_time: new Date().toISOString() },
    { id: 2, member_name: 'Karim Abdelaziz', phone: '01588889999', message: `تنبيه دخول مرفوض! عزيزي Karim Abdelaziz، نأسف لرفض دخولك لفرع Zamalek بسبب انتهاء الاشتراك (${expiredEnd}).`, sent_time: new Date().toISOString() }
  ];
  setLocalData('gms_whatsapp', mockWA);
  
  return { success: true, message: 'Database successfully seeded (Browser LocalStorage)!' };
}

// ----------------------------------------------------
// REST API Helpers with Client-Side Fallback
// ----------------------------------------------------

export async function getMembers(branch = 'All') {
  try {
    const res = await fetch(`${API_BASE}/members?branch=${branch}`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('Backend offline. Falling back to LocalStorage.');
    const local = getLocalData('gms_members');
    if (branch && branch !== 'All') {
      return local.filter(m => m.branch === branch);
    }
    return local;
  }
}

export async function addMember(memberData) {
  try {
    const res = await fetch(`${API_BASE}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberData)
    });
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('Backend offline. Adding member in LocalStorage.');
    const members = getLocalData('gms_members');
    
    // Generate next ID
    let nextId = 'GYM-1001';
    if (members.length > 0) {
      const sorted = [...members].sort((a,b) => b.id.localeCompare(a.id));
      const lastId = sorted[0].id;
      const num = parseInt(lastId.replace('GYM-', ''), 10) + 1;
      nextId = `GYM-${num}`;
    }

    const today = new Date().toISOString().split('T')[0];
    let endDate = null;
    let subStatus = 'No Subscription';
    if (memberData.initialSubscription) {
      const duration = parseInt(memberData.initialSubscription.duration_months, 10);
      const d = new Date();
      d.setMonth(d.getMonth() + duration);
      endDate = d.toISOString().split('T')[0];
      subStatus = 'Active';
    }

    const newM = {
      id: nextId,
      name: memberData.name,
      phone: memberData.phone,
      email: memberData.email || null,
      branch: memberData.branch || 'Maadi',
      created_at: new Date().toISOString(),
      status: 'Active',
      plan_name: memberData.initialSubscription ? memberData.initialSubscription.plan_name : null,
      start_date: memberData.initialSubscription ? today : null,
      end_date: endDate,
      sub_status: subStatus,
      price: memberData.initialSubscription ? memberData.initialSubscription.price : 0
    };

    members.unshift(newM);
    setLocalData('gms_members', members);

    // Save mock WhatsApp log
    const wa = getLocalData('gms_whatsapp');
    const waMsg = `مرحباً ${newM.name}! تم تسجيلك بنجاح في فرع ${newM.branch}.`;
    wa.unshift({ id: Date.now(), member_name: newM.name, phone: newM.phone, message: waMsg, sent_time: new Date().toISOString() });
    setLocalData('gms_whatsapp', wa);

    return newM;
  }
}

export async function getMember(id) {
  try {
    const res = await fetch(`${API_BASE}/members/${id}`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    const members = getLocalData('gms_members');
    const member = members.find(m => m.id === id);
    if (!member) throw new Error('Member not found');
    
    const subs = member.plan_name ? [{
      id: 1,
      member_id: id,
      plan_name: member.plan_name,
      start_date: member.start_date,
      end_date: member.end_date,
      price: member.price,
      status: member.sub_status
    }] : [];

    const attendance = getLocalData('gms_attendance').filter(a => a.member_id === id);

    return {
      ...member,
      subscriptions: subs,
      attendance: attendance
    };
  }
}

export async function updateMember(id, memberData) {
  try {
    const res = await fetch(`${API_BASE}/members/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberData)
    });
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    const members = getLocalData('gms_members');
    const index = members.findIndex(m => m.id === id);
    if (index === -1) throw new Error('Member not found');
    members[index] = { ...members[index], ...memberData };
    setLocalData('gms_members', members);
    return members[index];
  }
}

export async function addSubscription(id, subData) {
  try {
    const res = await fetch(`${API_BASE}/members/${id}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subData)
    });
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    const members = getLocalData('gms_members');
    const index = members.findIndex(m => m.id === id);
    if (index === -1) throw new Error('Member not found');

    const duration = parseInt(subData.duration_months, 10);
    const startDate = subData.start_date || new Date().toISOString().split('T')[0];
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + duration);
    const endDate = d.toISOString().split('T')[0];

    members[index].plan_name = subData.plan_name;
    members[index].start_date = startDate;
    members[index].end_date = endDate;
    members[index].sub_status = 'Active';
    members[index].price = subData.price;

    setLocalData('gms_members', members);

    // Save WhatsApp Log
    const wa = getLocalData('gms_whatsapp');
    const renewMsg = `مرحباً ${members[index].name}! تم تجديد اشتراكك بنجاح في باقة (${subData.plan_name}) حتى ${endDate}.`;
    wa.unshift({ id: Date.now(), member_name: members[index].name, phone: members[index].phone, message: renewMsg, sent_time: new Date().toISOString() });
    setLocalData('gms_whatsapp', wa);

    return { id: Date.now(), member_id: id, plan_name: subData.plan_name, start_date: startDate, end_date: endDate, price: subData.price, status: 'Active' };
  }
}

export async function scanAttendance(memberId) {
  try {
    const res = await fetch(`${API_BASE}/attendance/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: memberId })
    });
    return await res.json();
  } catch {
    console.warn('Backend offline. Simulating scan check-in locally.');
    const members = getLocalData('gms_members');
    const member = members.find(m => m.id === memberId || m.id.toLowerCase() === memberId.toLowerCase());
    
    if (!member) {
      return { allowed: false, member_name: 'Unknown', message: 'Member ID not found.' };
    }

    const today = new Date().toISOString().split('T')[0];
    const isAllowed = member.status === 'Active' && member.sub_status === 'Active' && member.end_date >= today;

    // Log check-in
    const attendance = getLocalData('gms_attendance');
    const reason = isAllowed ? `Subscription: ${member.plan_name}` : (member.end_date ? `Subscription expired on ${member.end_date}` : 'No subscription active');
    
    const newLog = {
      id: Date.now(),
      member_id: member.id,
      member_name: member.name,
      member_phone: member.phone,
      check_in_time: new Date().toISOString(),
      status: isAllowed ? 'Allowed' : 'Denied',
      notes: reason,
      branch: member.branch || 'Maadi'
    };
    attendance.unshift(newLog);
    setLocalData('gms_attendance', attendance);

    // WhatsApp simulated log
    const wa = getLocalData('gms_whatsapp');
    const waMsg = isAllowed 
      ? `أهلاً بك يا ${member.name}! تم تسجيل حضورك بنجاح في فرع ${member.branch}. ينتهي اشتراكك في ${member.end_date}.`
      : `تنبيه دخول مرفوض! عزيزي ${member.name}، تم رفض دخولك لفرع ${member.branch} بسبب انتهاء اشتراكك.`;
    
    wa.unshift({ id: Date.now(), member_name: member.name, phone: member.phone, message: waMsg, sent_time: new Date().toISOString() });
    setLocalData('gms_whatsapp', wa);

    return {
      allowed: isAllowed,
      member_name: member.name,
      plan_name: member.plan_name,
      end_date: member.end_date,
      message: isAllowed ? 'Access Granted. Welcome!' : `Access Denied. ${reason}.`,
      whatsappSim: waMsg
    };
  }
}

export async function getRecentAttendance() {
  try {
    const res = await fetch(`${API_BASE}/attendance/recent`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    return getLocalData('gms_attendance');
  }
}

export async function getDashboardStats(branch = 'All') {
  try {
    const res = await fetch(`${API_BASE}/dashboard/stats?branch=${branch}`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('Backend offline. Computing stats locally from LocalStorage.');
    const members = getLocalData('gms_members');
    const attendance = getLocalData('gms_attendance');
    const today = new Date().toISOString().split('T')[0];

    const filteredMembers = branch === 'All' ? members : members.filter(m => m.branch === branch);
    
    // Count stats
    const totalMembers = filteredMembers.length;
    const activeSubscriptions = filteredMembers.filter(m => m.sub_status === 'Active' && m.end_date >= today).length;
    const expiredSubscriptions = filteredMembers.filter(m => m.sub_status === 'Expired' || (m.sub_status === 'Active' && m.end_date < today)).length;
    
    const todayScans = attendance.filter(a => {
      const matchBranch = branch === 'All' || a.branch === branch;
      const isToday = a.check_in_time.split('T')[0] === today;
      return matchBranch && isToday && a.status === 'Allowed';
    }).length;

    // Branch breakdown (today)
    const branchBreakdown = { Maadi: 0, Zamalek: 0, Tagamoa: 0 };
    attendance.forEach(a => {
      const isToday = a.check_in_time.split('T')[0] === today;
      if (isToday && a.status === 'Allowed' && a.branch in branchBreakdown) {
        branchBreakdown[a.branch]++;
      }
    });

    return {
      totalMembers,
      activeSubscriptions,
      expiredSubscriptions,
      todayScans,
      branchBreakdown
    };
  }
}

export async function getWhatsappLogs() {
  try {
    const res = await fetch(`${API_BASE}/demo/whatsapp-logs`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    return getLocalData('gms_whatsapp');
  }
}

export async function seedDemoData() {
  try {
    const res = await fetch(`${API_BASE}/demo/seed`, { method: 'POST' });
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    console.warn('Backend offline. Seeding LocalStorage database locally.');
    return mockSeedData();
  }
}
