const express = require('express');
const cors = require('cors');
const { db, getNextMemberId } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Helper to format date to YYYY-MM-DD
function getLocalDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

// Helper to subtract days
function getLocalDateMinusDays(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return getLocalDateString(date);
}

// ----------------------------------------------------
// API Endpoints
// ----------------------------------------------------

// 1. Get all members (optionally filtered by branch) with their latest subscription status
app.get('/api/members', (req, res) => {
  const branch = req.query.branch;
  
  let query = `
    SELECT m.*, s.plan_name, s.start_date, s.end_date, s.status AS sub_status, s.price
    FROM members m
    LEFT JOIN (
      SELECT member_id, plan_name, start_date, end_date, status, price,
             ROW_NUMBER() OVER (PARTITION BY member_id ORDER BY end_date DESC, id DESC) as rn
      FROM subscriptions
    ) s ON m.id = s.member_id AND s.rn = 1
  `;
  
  const params = [];
  if (branch && branch !== 'All') {
    query += ` WHERE m.branch = ? `;
    params.push(branch);
  }
  
  query += ` ORDER BY m.created_at DESC `;

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Database query error' });
    }
    res.json(rows);
  });
});

// 2. Add a new member
app.post('/api/members', async (req, res) => {
  const { name, phone, email, branch, initialSubscription } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and Phone are required' });
  }

  const selectedBranch = branch || 'Maadi';

  try {
    const memberId = await getNextMemberId();

    db.serialize(() => {
      db.run(
        'INSERT INTO members (id, name, phone, email, branch) VALUES (?, ?, ?, ?, ?)',
        [memberId, name, phone, email || null, selectedBranch],
        function (err) {
          if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to create member' });
          }

          // If initial subscription is provided, create it
          if (initialSubscription && initialSubscription.plan_name) {
            const { plan_name, duration_months, price } = initialSubscription;
            const startDate = getLocalDateString();
            const endDateObj = new Date();
            endDateObj.setMonth(endDateObj.getMonth() + parseInt(duration_months, 10));
            const endDate = getLocalDateString(endDateObj);

            db.run(
              'INSERT INTO subscriptions (member_id, plan_name, start_date, end_date, price, status) VALUES (?, ?, ?, ?, ?, ?)',
              [memberId, plan_name, startDate, endDate, price || 0, 'Active'],
              function (subErr) {
                if (subErr) {
                  console.error(subErr.message);
                  return res.status(500).json({ error: 'Member created, but subscription failed' });
                }
                
                // Add simulated WhatsApp log for registration & subscription
                const welcomeMsg = `مرحباً ${name}! تهانينا لتسجيلك في Power Gym بفرع ${selectedBranch}. تم تفعيل باقة (${plan_name}) وتنتهي في ${endDate}. نتمنى لك تجربة رياضية ممتازة!`;
                db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [name, phone, welcomeMsg]);

                res.status(201).json({ id: memberId, name, phone, email, branch: selectedBranch, sub_status: 'Active', plan_name });
              }
            );
          } else {
            // Add simulated WhatsApp welcome log without subscription
            const welcomeMsg = `مرحباً ${name}! أهلاً بك في عائلة Power Gym بفرع ${selectedBranch}. يرجى التوجه للاستقبال للاشتراك بالباقة المناسبة لك لبدء التدريب.`;
            db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [name, phone, welcomeMsg]);

            res.status(201).json({ id: memberId, name, phone, email, branch: selectedBranch, sub_status: 'No Subscription', plan_name: null });
          }
        }
      );
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. Get single member details
app.get('/api/members/:id', (req, res) => {
  const memberId = req.params.id;

  db.get('SELECT * FROM members WHERE id = ?', [memberId], (err, member) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Database error' });
    }
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    db.all('SELECT * FROM subscriptions WHERE member_id = ? ORDER BY end_date DESC', [memberId], (err, subs) => {
      if (err) {
        console.error(err.message);
        return res.status(500).json({ error: 'Failed to retrieve subscriptions' });
      }

      db.all('SELECT * FROM attendance WHERE member_id = ? ORDER BY check_in_time DESC LIMIT 50', [memberId], (err, attendance) => {
        if (err) {
          console.error(err.message);
          return res.status(500).json({ error: 'Failed to retrieve attendance logs' });
        }

        res.json({
          ...member,
          subscriptions: subs,
          attendance: attendance
        });
      });
    });
  });
});

// 4. Update member info
app.put('/api/members/:id', (req, res) => {
  const memberId = req.params.id;
  const { name, phone, email, status, branch } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and Phone are required' });
  }

  db.run(
    'UPDATE members SET name = ?, phone = ?, email = ?, status = ?, branch = ? WHERE id = ?',
    [name, phone, email || null, status || 'Active', branch || 'Maadi', memberId],
    function (err) {
      if (err) {
        console.error(err.message);
        return res.status(500).json({ error: 'Failed to update member' });
      }
      res.json({ id: memberId, name, phone, email, status, branch });
    }
  );
});

// 5. Add a subscription to an existing member
app.post('/api/members/:id/subscriptions', (req, res) => {
  const memberId = req.params.id;
  const { plan_name, duration_months, price, start_date } = req.body;

  if (!plan_name || !duration_months) {
    return res.status(400).json({ error: 'Plan name and duration are required' });
  }

  const startDate = start_date || getLocalDateString();
  const endDateObj = new Date(startDate);
  endDateObj.setMonth(endDateObj.getMonth() + parseInt(duration_months, 10));
  const endDate = getLocalDateString(endDateObj);

  db.serialize(() => {
    db.run(
      'INSERT INTO subscriptions (member_id, plan_name, start_date, end_date, price, status) VALUES (?, ?, ?, ?, ?, ?)',
      [memberId, plan_name, startDate, endDate, price || 0, 'Active'],
      function (err) {
        if (err) {
          console.error(err.message);
          return res.status(500).json({ error: 'Failed to add subscription' });
        }
        
        // Fetch member name & phone to dispatch simulated WhatsApp alert
        db.get('SELECT name, phone, branch FROM members WHERE id = ?', [memberId], (err, member) => {
          if (member) {
            const renewMsg = `مرحباً ${member.name}! تم تجديد اشتراكك بنجاح في Power Gym بفرع ${member.branch}. باقتك الجديدة: (${plan_name}) صالحة حتى تاريخ ${endDate}. شكراً لثقتك بنا!`;
            db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [member.name, member.phone, renewMsg]);
          }
        });

        res.status(201).json({
          id: this.lastID,
          member_id: memberId,
          plan_name,
          start_date: startDate,
          end_date: endDate,
          price,
          status: 'Active'
        });
      }
    );
  });
});

// 6. Scan QR / barcode to log attendance (Check-in)
app.post('/api/attendance/scan', (req, res) => {
  const { member_id } = req.body;

  if (!member_id) {
    return res.status(400).json({ allowed: false, error: 'Member ID is required' });
  }

  const today = getLocalDateString();

  db.get('SELECT * FROM members WHERE id = ?', [member_id], (err, member) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ allowed: false, error: 'Database error' });
    }
    if (!member) {
      return res.status(404).json({ allowed: false, error: 'Member not found' });
    }

    const memberBranch = member.branch || 'Maadi';

    if (member.status === 'Inactive') {
      db.run(
        'INSERT INTO attendance (member_id, status, notes, branch) VALUES (?, ?, ?, ?)',
        [member_id, 'Denied', 'Member status is Inactive', memberBranch],
        function () {
          const waMsg = `تنبيه دخول مرفوض! عزيزي ${member.name}، تم رفض دخولك لفرع ${memberBranch} لأن حسابك معلق أو غير نشط. يرجى مراجعة الكاونتر.`;
          db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [member.name, member.phone, waMsg]);

          return res.json({ allowed: false, member_name: member.name, message: 'Member account is inactive.', whatsappSim: waMsg });
        }
      );
      return;
    }

    const subQuery = `
      SELECT * FROM subscriptions 
      WHERE member_id = ? AND status = 'Active' AND end_date >= ?
      ORDER BY end_date DESC LIMIT 1
    `;

    db.get(subQuery, [member_id, today], (subErr, activeSub) => {
      if (subErr) {
        console.error(subErr.message);
        return res.status(500).json({ allowed: false, error: 'Database error checking subscription' });
      }

      if (activeSub) {
        db.run(
          'INSERT INTO attendance (member_id, status, notes, branch) VALUES (?, ?, ?, ?)',
          [member_id, 'Allowed', `Subscription: ${activeSub.plan_name}`, memberBranch],
          function (logErr) {
            if (logErr) console.error(logErr.message);
            
            // Dispatch WhatsApp log
            const waMsg = `دخول صالة التمرين: أهلاً بك يا ${member.name}! تم تسجيل حضورك بنجاح في فرع ${memberBranch} الساعة ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}. ينتهي اشتراكك في ${activeSub.end_date}. نتمنى لك تمريناً بطلاً!`;
            db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [member.name, member.phone, waMsg]);

            res.json({
              allowed: true,
              member_name: member.name,
              plan_name: activeSub.plan_name,
              end_date: activeSub.end_date,
              message: 'Access Granted. Welcome!',
              whatsappSim: waMsg
            });
          }
        );
      } else {
        db.get(
          'SELECT * FROM subscriptions WHERE member_id = ? ORDER BY end_date DESC LIMIT 1',
          [member_id],
          (expErr, lastSub) => {
            const reason = lastSub 
              ? `Subscription expired on ${lastSub.end_date}`
              : 'No subscription history';

            db.run(
              'INSERT INTO attendance (member_id, status, notes, branch) VALUES (?, ?, ?, ?)',
              [member_id, 'Denied', reason, memberBranch],
              function (logErr) {
                if (logErr) console.error(logErr.message);
                
                const waMsg = `تنبيه دخول مرفوض! عزيزي ${member.name}، نأسف لإعلامك برفض دخولك لفرع ${memberBranch} بسبب انتهاء اشتراكك (${reason}). يرجى تجديد الباقة للتمكن من الدخول.`;
                db.run('INSERT INTO whatsapp_logs (member_name, phone, message) VALUES (?, ?, ?)', [member.name, member.phone, waMsg]);

                res.json({
                  allowed: false,
                  member_name: member.name,
                  message: `Access Denied. ${reason}.`,
                  whatsappSim: waMsg
                });
              }
            );
          }
        );
      }
    });
  });
});

// 7. Get recent check-ins
app.get('/api/attendance/recent', (req, res) => {
  const query = `
    SELECT a.*, m.name as member_name, m.phone as member_phone
    FROM attendance a
    JOIN members m ON a.member_id = m.id
    ORDER BY a.check_in_time DESC LIMIT 15
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// 8. Get dashboard stats (optionally filtered by branch)
app.get('/api/dashboard/stats', (req, res) => {
  const today = getLocalDateString();
  const branch = req.query.branch;

  let memberCountQuery = 'SELECT COUNT(*) as count FROM members';
  let activeSubQuery = `
    SELECT COUNT(DISTINCT m.id) as count 
    FROM subscriptions s 
    JOIN members m ON s.member_id = m.id 
    WHERE s.status = 'Active' AND s.end_date >= ?
  `;
  let expiredSubQuery = `
    SELECT COUNT(DISTINCT m.id) as count 
    FROM subscriptions s
    JOIN members m ON s.member_id = m.id
    WHERE m.id NOT IN (
      SELECT DISTINCT member_id FROM subscriptions WHERE status = 'Active' AND end_date >= ?
    )
  `;
  let todayScansQuery = `SELECT COUNT(*) as count FROM attendance WHERE DATE(check_in_time) = ? AND status = 'Allowed'`;

  const memberParams = [];
  const activeParams = [today];
  const expiredParams = [today];
  const scansParams = [today];

  if (branch && branch !== 'All') {
    memberCountQuery += ' WHERE branch = ?';
    memberParams.push(branch);

    activeSubQuery += ' AND m.branch = ?';
    activeParams.push(branch);

    expiredSubQuery += ' AND m.branch = ?';
    expiredParams.push(branch);

    todayScansQuery += ' AND branch = ?';
    scansParams.push(branch);
  }

  db.get(memberCountQuery, memberParams, (err, r1) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.get(activeSubQuery, activeParams, (err, r2) => {
      if (err) return res.status(500).json({ error: err.message });
      
      db.get(expiredSubQuery, expiredParams, (err, r3) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.get(todayScansQuery, scansParams, (err, r4) => {
          if (err) return res.status(500).json({ error: err.message });
          
          // Add branch-specific check-ins chart data
          const branchChartQuery = `
            SELECT branch, COUNT(*) as count 
            FROM attendance 
            WHERE DATE(check_in_time) = ? AND status = 'Allowed' 
            GROUP BY branch
          `;
          
          db.all(branchChartQuery, [today], (err, branchRows) => {
            if (err) return res.status(500).json({ error: err.message });
            
            // Format branch stats nicely
            const branchBreakdown = { Maadi: 0, Zamalek: 0, Tagamoa: 0 };
            branchRows.forEach(row => {
              if (row.branch in branchBreakdown) {
                branchBreakdown[row.branch] = row.count;
              }
            });

            res.json({
              totalMembers: r1.count,
              activeSubscriptions: r2.count,
              expiredSubscriptions: r3.count,
              todayScans: r4.count,
              branchBreakdown
            });
          });
        });
      });
    });
  });
});

// 9. Get WhatsApp logs (Simulated logs for presentation)
app.get('/api/demo/whatsapp-logs', (req, res) => {
  db.all('SELECT * FROM whatsapp_logs ORDER BY sent_time DESC LIMIT 15', [], (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// 10. Seed Demo Data (Reset database and insert mock gym stats)
app.post('/api/demo/seed', (req, res) => {
  console.log('Seeding demo data...');

  db.serialize(() => {
    // Disable constraints temporarily or just truncate tables
    db.run('DELETE FROM attendance');
    db.run('DELETE FROM subscriptions');
    db.run('DELETE FROM members');
    db.run('DELETE FROM whatsapp_logs');

    // 15 Mock Members with different branches
    const mockMembers = [
      { id: 'GYM-1001', name: 'Ahmed Kamal', phone: '01011112222', email: 'ahmed.kamal@mail.com', branch: 'Maadi' },
      { id: 'GYM-1002', name: 'Mohamed Ibrahim', phone: '01122223333', email: 'm.ibrahim@mail.com', branch: 'Maadi' },
      { id: 'GYM-1003', name: 'Sherif Aly', phone: '01233334444', email: 'sherif.aly@mail.com', branch: 'Maadi' },
      { id: 'GYM-1004', name: 'Hossam Hassan', phone: '01544445555', email: 'hossam.h@mail.com', branch: 'Maadi' },
      { id: 'GYM-1005', name: 'Nour El-Din', phone: '01055556666', email: 'nour.din@mail.com', branch: 'Maadi' },

      { id: 'GYM-1006', name: 'Youssef Omar', phone: '01166667777', email: 'youssef@mail.com', branch: 'Zamalek' },
      { id: 'GYM-1007', name: 'Mostafa Mahmoud', phone: '01277778888', email: 'mostafa.m@mail.com', branch: 'Zamalek' },
      { id: 'GYM-1008', name: 'Karim Abdelaziz', phone: '01588889999', email: 'karim.a@mail.com', branch: 'Zamalek' },
      { id: 'GYM-1009', name: 'Tarek Sabry', phone: '01099990000', email: 'tarek@mail.com', branch: 'Zamalek' },
      { id: 'GYM-1010', name: 'Aly Ramzy', phone: '01100001111', email: 'aly.ramzy@mail.com', branch: 'Zamalek' },

      { id: 'GYM-1011', name: 'Omar El-Shenawy', phone: '01211113333', email: 'shenawy@mail.com', branch: 'Tagamoa' },
      { id: 'GYM-1012', name: 'Ziad Mansour', phone: '01522224444', email: 'ziad@mail.com', branch: 'Tagamoa' },
      { id: 'GYM-1013', name: 'Hassan Riad', phone: '01033335555', email: 'h.riad@mail.com', branch: 'Tagamoa' },
      { id: 'GYM-1014', name: 'Seif Hegazi', phone: '01144446666', email: 'seif.h@mail.com', branch: 'Tagamoa' },
      { id: 'GYM-1015', name: 'Mahmoud Saad', phone: '01255557777', email: 'm.saad@mail.com', branch: 'Tagamoa' },
    ];

    // Insert members
    const stmt = db.prepare('INSERT INTO members (id, name, phone, email, branch) VALUES (?, ?, ?, ?, ?)');
    mockMembers.forEach(m => {
      stmt.run(m.id, m.name, m.phone, m.email, m.branch);
    });
    stmt.finalize();

    // 2. Insert Subscriptions
    // We want active plans, expired plans, and no plans
    const today = new Date();
    
    // Active subs (ends next month)
    const activeEnd = getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()));
    // Expired subs (ended 5 days ago)
    const expiredEnd = getLocalDateMinusDays(5);
    const pastStart = getLocalDateMinusDays(35);

    const subStmt = db.prepare('INSERT INTO subscriptions (member_id, plan_name, start_date, end_date, price, status) VALUES (?, ?, ?, ?, ?, ?)');
    
    // Active subscriptions
    subStmt.run('GYM-1001', 'Monthly Basic', getLocalDateString(), activeEnd, 300, 'Active');
    subStmt.run('GYM-1002', '3-Months Standard', getLocalDateMinusDays(20), getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 2, today.getDate())), 800, 'Active');
    subStmt.run('GYM-1003', '12-Months Platinum', getLocalDateMinusDays(100), getLocalDateString(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate())), 2800, 'Active');
    subStmt.run('GYM-1006', 'Monthly Basic', getLocalDateMinusDays(10), getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate())), 300, 'Active');
    subStmt.run('GYM-1007', 'VIP PT (Personal Trainer)', getLocalDateString(), activeEnd, 1500, 'Active');
    subStmt.run('GYM-1011', '6-Months Golden', getLocalDateMinusDays(60), getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 4, today.getDate())), 1500, 'Active');
    subStmt.run('GYM-1012', 'Monthly Basic', getLocalDateString(), activeEnd, 300, 'Active');
    subStmt.run('GYM-1013', '3-Months Standard', getLocalDateMinusDays(15), getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 2, today.getDate())), 800, 'Active');

    // Expired subscriptions
    subStmt.run('GYM-1004', 'Monthly Basic', pastStart, expiredEnd, 300, 'Active'); // will evaluate as expired because end_date is past
    subStmt.run('GYM-1008', 'Monthly Basic', pastStart, expiredEnd, 300, 'Active');
    subStmt.run('GYM-1009', '3-Months Standard', getLocalDateMinusDays(100), getLocalDateMinusDays(10), 800, 'Active');
    subStmt.run('GYM-1014', 'Monthly Basic', pastStart, expiredEnd, 300, 'Active');

    // GYM-1005, GYM-1010, GYM-1015 left with NO subscription

    subStmt.finalize();

    // 3. Insert Attendance history for the last 3 days
    const attStmt = db.prepare('INSERT INTO attendance (member_id, check_in_time, status, notes, branch) VALUES (?, ?, ?, ?, ?)');
    
    // Check-ins for Today
    attStmt.run('GYM-1001', `${getLocalDateString()} 10:15:30`, 'Allowed', 'Subscription: Monthly Basic', 'Maadi');
    attStmt.run('GYM-1002', `${getLocalDateString()} 12:45:12`, 'Allowed', 'Subscription: 3-Months Standard', 'Maadi');
    attStmt.run('GYM-1003', `${getLocalDateString()} 18:30:45`, 'Allowed', 'Subscription: 12-Months Platinum', 'Maadi');
    attStmt.run('GYM-1004', `${getLocalDateString()} 14:02:10`, 'Denied', 'Subscription expired on ' + expiredEnd, 'Maadi');
    
    attStmt.run('GYM-1006', `${getLocalDateString()} 09:22:15`, 'Allowed', 'Subscription: Monthly Basic', 'Zamalek');
    attStmt.run('GYM-1007', `${getLocalDateString()} 15:40:00`, 'Allowed', 'Subscription: VIP PT (Personal Trainer)', 'Zamalek');
    attStmt.run('GYM-1008', `${getLocalDateString()} 17:15:30`, 'Denied', 'Subscription expired on ' + expiredEnd, 'Zamalek');

    attStmt.run('GYM-1011', `${getLocalDateString()} 08:30:10`, 'Allowed', 'Subscription: 6-Months Golden', 'Tagamoa');
    attStmt.run('GYM-1012', `${getLocalDateString()} 11:12:40`, 'Allowed', 'Subscription: Monthly Basic', 'Tagamoa');
    attStmt.run('GYM-1013', `${getLocalDateString()} 16:55:20`, 'Allowed', 'Subscription: 3-Months Standard', 'Tagamoa');
    attStmt.run('GYM-1015', `${getLocalDateString()} 19:22:00`, 'Denied', 'No subscription history', 'Tagamoa');

    // Check-ins for Yesterday
    const yesterday = getLocalDateMinusDays(1);
    attStmt.run('GYM-1001', `${yesterday} 09:10:00`, 'Allowed', 'Subscription: Monthly Basic', 'Maadi');
    attStmt.run('GYM-1002', `${yesterday} 11:30:00`, 'Allowed', 'Subscription: 3-Months Standard', 'Maadi');
    attStmt.run('GYM-1006', `${yesterday} 08:15:00`, 'Allowed', 'Subscription: Monthly Basic', 'Zamalek');
    attStmt.run('GYM-1007', `${yesterday} 16:00:00`, 'Allowed', 'Subscription: VIP PT (Personal Trainer)', 'Zamalek');
    attStmt.run('GYM-1011', `${yesterday} 07:45:00`, 'Allowed', 'Subscription: 6-Months Golden', 'Tagamoa');

    attStmt.finalize();

    // 4. Insert simulated WhatsApp Log dispatches
    const waStmt = db.prepare('INSERT INTO whatsapp_logs (member_name, phone, message, sent_time) VALUES (?, ?, ?, ?)');
    
    waStmt.run('Ahmed Kamal', '01011112222', 'دخول صالة التمرين: أهلاً بك يا Ahmed Kamal! تم تسجيل حضورك بنجاح في فرع Maadi. نتمنى لك تمريناً بطلاً!', `${getLocalDateString()} 10:15:35`);
    waStmt.run('Hossam Hassan', '01544445555', 'تنبيه دخول مرفوض! عزيزي Hossam Hassan، نأسف لإعلامك برفض دخولك لفرع Maadi بسبب انتهاء اشتراكك (' + expiredEnd + '). يرجى تجديد الباقة.', `${getLocalDateString()} 14:02:15`);
    waStmt.run('Mostafa Mahmoud', '01277778888', 'دخول صالة التمرين: أهلاً بك يا Mostafa Mahmoud! تم تسجيل حضورك بنجاح في فرع Zamalek. نتمنى لك تمريناً بطلاً!', `${getLocalDateString()} 15:40:05`);
    waStmt.run('Omar El-Shenawy', '01211113333', 'دخول صالة التمرين: أهلاً بك يا Omar El-Shenawy! تم تسجيل حضورك بنجاح في فرع Tagamoa. نتمنى لك تمريناً بطلاً!', `${getLocalDateString()} 08:30:15`);
    waStmt.run('Mahmoud Saad', '01255557777', 'تنبيه دخول مرفوض! عزيزي Mahmoud Saad، نأسف لإعلامك برفض دخولك لفرع Tagamoa بسبب عدم وجود اشتراك فعال. يرجى التوجه للاستقبال.', `${getLocalDateString()} 19:22:05`);

    waStmt.finalize();

    console.log('Demo data successfully seeded.');
    res.json({ success: true, message: 'Database successfully seeded with simulated brand data!' });
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
