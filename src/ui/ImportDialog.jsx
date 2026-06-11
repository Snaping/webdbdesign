import { useState } from 'react';
import { importSql } from '../sql/importSql.js';
import { loadSchema } from '../model/schema.js';
import { useDialect } from '../hooks/useStore.js';

export default function ImportDialog({ onClose }) {
  const dialect = useDialect();
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const doImport = () => {
    setError('');
    try {
      const result = importSql(text, dialect);
      if (!result.tables.length) {
        setError('未解析到任何 CREATE TABLE 语句');
        return;
      }
      loadSchema(result);
      onClose();
    } catch (err) {
      setError('解析失败：' + (err?.message || String(err)));
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>导入 SQL · {dialect === 'postgresql' ? 'PostgreSQL' : 'MySQL'}</span>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="hint">
          粘贴 CREATE TABLE 语句（含外键），或上传 .sql 文件。导入会替换当前关系图并同步给协作者。
        </p>
        <input type="file" accept=".sql,text/plain" onChange={handleFile} />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'CREATE TABLE users (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  name VARCHAR(255) NOT NULL\n);'}
          rows={12}
          spellCheck={false}
        />
        {error && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>
            取消
          </button>
          <button className="btn primary" onClick={doImport}>
            导入并替换
          </button>
        </div>
      </div>
    </div>
  );
}
