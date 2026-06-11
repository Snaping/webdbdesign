import { useEffect, useMemo, useState } from 'react';
import { ymTables, ymRels, ymMeta, awareness } from '../model/ydoc.js';
import { getSchema, getDialect } from '../model/schema.js';
import { validateSchema } from '../model/validation.js';

// Subscribe to the Yjs document and expose the current schema snapshot to React.
// A fresh snapshot is produced only when the document actually changes, so this
// does not cause render loops.
export function useSchema() {
  const [schema, setSchema] = useState(() => getSchema());
  useEffect(() => {
    const update = () => setSchema(getSchema());
    ymTables.observeDeep(update);
    ymRels.observeDeep(update);
    return () => {
      ymTables.unobserveDeep(update);
      ymRels.unobserveDeep(update);
    };
  }, []);
  return schema;
}

// Validation issues derived from the current schema.
export function useIssues(schema) {
  return useMemo(() => validateSchema(schema), [schema]);
}

// Shared SQL dialect (stored in the Yjs meta map so collaborators share it).
export function useDialect() {
  const [dialect, setDialect] = useState(() => getDialect());
  useEffect(() => {
    const update = () => setDialect(getDialect());
    ymMeta.observe(update);
    return () => ymMeta.unobserve(update);
  }, []);
  return dialect;
}

// Remote collaborators currently present in the room (excludes self).
export function useAwareness() {
  const [peers, setPeers] = useState([]);
  useEffect(() => {
    const update = () => {
      const list = [];
      awareness.getStates().forEach((state, clientId) => {
        if (clientId === awareness.clientID) return;
        if (state.user) list.push({ clientId, ...state.user, selectedTable: state.selectedTable });
      });
      setPeers(list);
    };
    awareness.on('change', update);
    update();
    return () => awareness.off('change', update);
  }, []);
  return peers;
}
