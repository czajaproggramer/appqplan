const fs = require('node:fs/promises');
const { test, expect } = require('./planner');

const readDownload = async (download) => fs.readFile(await download.path());

test('Export writes the events as an .ics file', async ({ planner, page }) => {
  await planner.open();
  await expect(planner.exportButton).toBeDisabled();
  await planner.add(23, 'Late');
  await planner.add(9, 'Gym, then swim; maybe');
  await expect(planner.exportButton).toBeEnabled();

  const [download] = await Promise.all([page.waitForEvent('download'), planner.exportButton.click()]);
  expect(download.suggestedFilename()).toBe('qplan-events-2026-03-11.ics');
  const ics = (await readDownload(download)).toString();
  expect(ics.replace(/DTSTAMP:\d{8}T\d{6}Z/g, 'DTSTAMP:now').split('\r\n')).toEqual([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QPlan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:2026-03-11-2@qplan', 'DTSTAMP:now',
    'DTSTART:20260311T080000Z', 'DTEND:20260311T081500Z',   // Warsaw is UTC+1
    'SUMMARY:Gym\\, then swim\\; maybe', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:2026-03-11-1@qplan', 'DTSTAMP:now',
    'DTSTART:20260311T220000Z', 'DTEND:20260311T221500Z', 'SUMMARY:Late', 'END:VEVENT',
    'END:VCALENDAR', '',
  ]);
});

// An A4 page at 300 DPI: size and resolution are in the PNG's first chunks.
function expectA4Png(png) {
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([2480, 3508]);
  expect(png.subarray(37, 41).toString()).toBe('pHYs');
  expect(png.readUInt32BE(41)).toBe(11811);   // pixels per metre
}

test('Print downloads an A4 image and shows it in a new tab', async ({ planner, page, context }) => {
  await planner.open();
  await planner.add(9, 'Gym');
  const [download, tab] = await Promise.all([
    page.waitForEvent('download'), context.waitForEvent('page'), planner.printButton.click(),
  ]);
  expect(download.suggestedFilename()).toBe('qplan-2026-03-11.png');
  expectA4Png(await readDownload(download));
  await expect.poll(() => tab.url()).toMatch(/^blob:/);
});

test('Ctrl+P prints the image even while typing', async ({ planner, page }) => {
  await planner.open();
  await planner.todos.first().click();
  const [download] = await Promise.all([page.waitForEvent('download'), planner.keys.press('Control+p')]);
  expectA4Png(await readDownload(download));
  await expect(planner.todos.first()).toHaveValue('');
});

test('the print uses its own fonts', async ({ planner, page }) => {
  const fonts = [];
  page.on('response', (r) => { if (/woff2/.test(r.url())) fonts.push([r.url(), r.status()]); });
  await planner.open();
  await expect.poll(() => fonts.filter(([url]) => /patrick-hand.*400|karla.*500/.test(url)).length).toBeGreaterThanOrEqual(2);
  expect(fonts.every(([, status]) => status === 200)).toBe(true);
});
