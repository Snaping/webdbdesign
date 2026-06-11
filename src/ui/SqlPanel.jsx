import { useMemo } from 'react';
import { useSchema, useDialect } from '../hooks/useStore.js';
import { generateSql } from '../sql/generate.js';

export default function SqlPanel() {
  const schema = useSchema();
  const dialect = useDialect();
  const sql = useMemo(() => generateSql(schema, dialect), [schema, dialect]);

  const copy = () => {
    navigator.clipboard?.writeText(sql);
  };
  const download = () => {
    const blob = new Blob([sql], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema.${dialect}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel sql-panel">
      <div className="panel-head">
        <span>SQL · {dialect === 'postgresql' ? 'PostgreSQL' : 'MySQL'}</span>
        <span className="panel-actions">
          <button className="btn small" onClick={copy}>
            复制
          </button>
          <button className="btn small" onClick={download}>
            下载
          </button>
        </span>
      </div>
      <pre className="sql-output">{sql}</pre>
    </div>
  );
}
