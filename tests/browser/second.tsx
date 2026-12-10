// Dev-only: a second, separately bundled copy of Omakase on the scenes page (#Copies), as when an app and a
// micro-frontend each bring their own. scripts/test-browser.mjs bundles it on its own, so its modules are a second copy.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Modal } from '../../react';

function Copy() {
  const [open, setOpen] = React.useState(false);
  (window as unknown as { om: Record<string, unknown> }).om.openB = () => setOpen(true);
  return <div><button id="open-b" onClick={() => setOpen(true)}>open B</button>
    <Modal open={open} title="B" onClose={() => setOpen(false)}><button id="in-b">in B</button></Modal></div>;
}
if (location.hash === '#Copies') {
  const second = document.createElement('div');
  document.body.appendChild(second);
  createRoot(second).render(<React.StrictMode><Copy /></React.StrictMode>);
}
