import { useState } from 'react';
import FlowCanvas from './canvas/FlowCanvas.jsx';
import Toolbar from './ui/Toolbar.jsx';
import SqlPanel from './ui/SqlPanel.jsx';
import ValidationPanel from './ui/ValidationPanel.jsx';
import PresenceBar from './ui/PresenceBar.jsx';
import ImportDialog from './ui/ImportDialog.jsx';
import { COMMON_TYPES } from './model/types.js';

export default function App() {
  const [importOpen, setImportOpen] = useState(false);

  return (
    <div className="app">
      <header className="app-top">
        <Toolbar onImport={() => setImportOpen(true)} />
        <PresenceBar />
      </header>

      <main className="app-body">
        <section className="canvas-area">
          <FlowCanvas />
        </section>
        <aside className="side-panels">
          <ValidationPanel />
          <SqlPanel />
        </aside>
      </main>

      {/* Shared type suggestions for every field-type input. */}
      <datalist id="sql-types">
        {COMMON_TYPES.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      {importOpen && <ImportDialog onClose={() => setImportOpen(false)} />}
    </div>
  );
}
