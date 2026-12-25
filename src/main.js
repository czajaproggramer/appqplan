import { mount } from 'svelte';
import '../ruled-design-system/tokens.css';
import './app.css';
import App from './App.svelte';
import { openDay } from './lib/days.js';
import { scrollToFirstHour } from './lib/view.js';
import { loadPrintFonts } from './lib/print.js';
import { startSync } from './lib/sync.js';
import { startCalendar } from './lib/calendar.js';

openDay(new Date());
mount(App, { target: document.body });
scrollToFirstHour();

loadPrintFonts();
startCalendar();   // before sync, which tells it about the account
startSync();
