import { useEffect, useState } from 'react';
import { Handle, Position, useUpdateNodeInternals } from '@xyflow/react';
import {
  addField,
  removeField,
  updateField,
  removeTable,
  renameTable,
} from '../model/schema.js';
import { handleId } from './flowMap.js';

export default function TableNode({ id, data }) {
  const { table, issueLevel } = data;
  const updateInternals = useUpdateNodeInternals();
  const [editingName, setEditingName] = useState(false);

  // React Flow must recompute handle geometry when fields are added/removed.
  useEffect(() => {
    updateInternals(id);
  }, [id, table.fields.length, updateInternals]);

  const borderColor =
    issueLevel === 'error' ? '#ef4444' : issueLevel === 'warning' ? '#f59e0b' : '#cbd5e1';

  return (
    <div className="table-node" style={{ borderColor }}>
      <div className="table-header">
        {editingName ? (
          <input
            autoFocus
            className="table-name-input"
            defaultValue={table.name}
            onBlur={(e) => {
              renameTable(id, e.target.value.trim() || table.name);
              setEditingName(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        ) : (
          <span className="table-name" onDoubleClick={() => setEditingName(true)} title="双击重命名">
            {table.name}
          </span>
        )}
        <button className="icon-btn" title="删除表" onClick={() => removeTable(id)}>
          ✕
        </button>
      </div>

      <div className="table-fields">
        {table.fields.map((f) => (
          <div className="field-row" key={f.id}>
            <Handle
              type="source"
              position={Position.Left}
              id={handleId(f.id, 'l')}
              className="field-handle"
            />
            <button
              className={'pk-btn' + (f.primaryKey ? ' active' : '')}
              title="切换主键"
              onClick={() =>
                updateField(id, f.id, {
                  primaryKey: !f.primaryKey,
                  nullable: f.primaryKey ? f.nullable : false,
                })
              }
            >
              🔑
            </button>
            <input
              className="field-name"
              value={f.name}
              onChange={(e) => updateField(id, f.id, { name: e.target.value })}
            />
            <input
              className="field-type"
              list="sql-types"
              value={f.type}
              onChange={(e) => updateField(id, f.id, { type: e.target.value })}
            />
            <label className="nullable-box" title="允许为空">
              <input
                type="checkbox"
                checked={f.nullable}
                disabled={f.primaryKey}
                onChange={(e) => updateField(id, f.id, { nullable: e.target.checked })}
              />
              <span>NULL</span>
            </label>
            <button className="icon-btn small" title="删除字段" onClick={() => removeField(id, f.id)}>
              ✕
            </button>
            <Handle
              type="source"
              position={Position.Right}
              id={handleId(f.id, 'r')}
              className="field-handle"
            />
          </div>
        ))}
      </div>

      <button className="add-field-btn" onClick={() => addField(id)}>
        + 字段
      </button>
    </div>
  );
}
