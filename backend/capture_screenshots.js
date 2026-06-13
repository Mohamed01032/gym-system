const puppeteer = require('puppeteer');

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function clickNavLink(page, tabName) {
  const links = await page.$$('.nav-link');
  for (let link of links) {
    const text = await page.evaluate(el => el.textContent, link);
    if (text.toLowerCase().includes(tabName.toLowerCase())) {
      // Use evaluate click for 100% reliable React onClick triggering
      await page.evaluate(el => el.click(), link);
      return;
    }
  }
  throw new Error(`Nav link ${tabName} not found`);
}

async function run() {
  console.log('Launching headless browser to capture screenshots...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  // Set resolution to 1080p
  await page.setViewport({ width: 1920, height: 1080 });

  // Auto-accept alert dialogs
  page.on('dialog', async dialog => {
    console.log('Alert dialog popped up:', dialog.message());
    await dialog.accept();
  });

  try {
    console.log('Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });
    await delay(3000);

    // 1. Click "Load Demo Data"
    console.log('Loading demo seed data...');
    const buttons = await page.$$('button');
    let seedBtn = null;
    for (let btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text.includes('Load Demo Data')) {
        seedBtn = btn;
        break;
      }
    }

    if (seedBtn) {
      await page.evaluate(el => el.click(), seedBtn);
      console.log('Clicked Load Demo Data. Waiting for page reload...');
      await delay(4000); // wait for seed and page reload
    } else {
      console.log('Warning: Load Demo Data button not found.');
    }

    // 2. Capture Dark Mode Dashboard
    console.log('Taking screenshot of Dark Mode Dashboard...');
    await page.screenshot({ path: '..\\1_dashboard_dark.png' });

    // 3. Click Theme Toggle to get Light Mode
    console.log('Toggling theme to Light Mode...');
    const themeBtn = await page.evaluateHandle(() => {
      const buttons = document.querySelectorAll('aside button');
      return buttons[buttons.length - 1]; // Theme Toggle
    });
    if (themeBtn) {
      await page.evaluate(el => el.click(), themeBtn);
      await delay(1000);
      console.log('Taking screenshot of Light Mode Dashboard...');
      await page.screenshot({ path: '..\\2_dashboard_light.png' });

      // Switch back to Dark Mode
      await page.evaluate(el => el.click(), themeBtn);
      await delay(1000);
    }

    // 4. Go to Members tab
    console.log('Navigating to Members registry...');
    await clickNavLink(page, 'Members');
    await delay(1500);
    console.log('Taking screenshot of Members Page...');
    await page.screenshot({ path: '..\\3_members_page.png' });

    // 5. Open QR Modal of first member
    console.log('Opening QR Membership Card modal...');
    const qrBtn = await page.$('.custom-table tbody tr button'); // first action button
    if (qrBtn) {
      await page.evaluate(el => el.click(), qrBtn);
      await delay(1000);
      console.log('Taking screenshot of Membership QR Card...');
      await page.screenshot({ path: '..\\4_membership_card.png' });

      // Close modal by pressing Escape
      await page.keyboard.press('Escape');
      await delay(1000);
    }

    // 6. Go to Check-in Gate tab
    console.log('Navigating to Gate Scanner...');
    await clickNavLink(page, 'Gate');
    await delay(2000);

    // Enter active ID (GYM-1001)
    console.log('Simulating active check-in (GYM-1001)...');
    await page.waitForSelector('input[type="text"]', { timeout: 5000 });
    await page.type('input[type="text"]', 'GYM-1001');
    const checkInBtn = await page.evaluateHandle(() => {
      return Array.from(document.querySelectorAll('form button')).find(el => el.textContent.includes('Check-in'));
    });
    if (checkInBtn) {
      await page.evaluate(el => el.click(), checkInBtn);
      await delay(2000); // wait for gate animation
      console.log('Taking screenshot of Gate Allowed status...');
      await page.screenshot({ path: '..\\5_gate_allowed.png' });
    }

    // Enter expired ID (GYM-1004)
    console.log('Simulating expired check-in (GYM-1004)...');
    await page.click('input[type="text"]', { clickCount: 3 });
    await page.keyboard.press('Backspace');
    await page.type('input[type="text"]', 'GYM-1004');
    if (checkInBtn) {
      await page.evaluate(el => el.click(), checkInBtn);
      await delay(2000);
      console.log('Taking screenshot of Gate Denied status...');
      await page.screenshot({ path: '..\\6_gate_denied.png' });
    }

    // 7. Test Receptionist Role Restrictions
    console.log('Testing Receptionist restrictions view...');
    await clickNavLink(page, 'Dashboard');
    await delay(1500);

    // Switch Role to receptionist
    await page.select('aside select', 'receptionist');
    await delay(1500);
    console.log('Taking screenshot of Receptionist blurred Dashboard...');
    await page.screenshot({ path: '..\\7_dashboard_receptionist.png' });

    console.log('All screenshots captured successfully!');
  } catch (err) {
    console.error('Error during screenshot capture:', err);
  } finally {
    await browser.close();
  }
}

run();
