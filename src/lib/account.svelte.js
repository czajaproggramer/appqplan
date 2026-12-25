// What the account menu and the dialogs show. sync.js and calendar.js keep it up to date.
export const account = $state({
  loggedIn: false,
  email: '',
  status: 'connecting',        // 'connecting' | 'synced' | 'offline'
  menuOpen: false,
  merge: { local: 0, cloud: 0 },   // saved days on this device and in the account, for MergeDialog
});

export const calendar = $state({
  status: null,                // 'connected' | 'reconnect' | 'removed', or null: never connected
  busy: false,                 // a connect, sync or disconnect call is running
  connecting: false,
  message: '',                 // an error to show under the menu item
  deleteWithAccount: true,     // the checkbox in DeleteAccountDialog
});

// Opens one of the components/dialogs/ by id. Resolves to the value of the button that closed
// it, or 'cancel' for Esc.
export function askDialog(id) {
  const dialog = document.getElementById(id);
  dialog.returnValue = '';
  dialog.showModal();
  dialog.querySelector('[data-autofocus]')?.focus();
  return new Promise((resolve) => {
    // The form's submit comes first: some hidden or background tabs delay the close event.
    dialog.querySelector('form').addEventListener('submit', (e) => resolve(e.submitter?.value || 'cancel'), { once: true });
    dialog.addEventListener('close', () => resolve(dialog.returnValue || 'cancel'), { once: true });
  });
}
