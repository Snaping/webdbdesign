import { addTable, setDialect } from '../model/schema.js';
import { useDialect } from '../hooks/useStore.js';

export default function Toolbar({ onImport }) {
  const dialect = useDialect();
  return (
    <div className="toolbar">
      <strong className="brand">DB 关系图设计器</strong>
      <button
        className="btn primary"
        onClick={() => addTable(140 + Math.random() * 220, 120 + Math.random() * 140)}
      >
        + 添加表
      </button>
      <button className="btn" onClick={onImport}>
        导入 SQL
      </button>
      <div className="toolbar-spacer" />
      <label className="dialect-select">
        方言
        <select value={dialect} onChange={(e) => setDialect(e.target.value)}>
          <option value="mysql">MySQL</option>
          <option value="postgresql">PostgreSQL</option>
        </select>
      </label>
    </div>
  );
}
