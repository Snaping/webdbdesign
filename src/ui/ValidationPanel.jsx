import { useSchema, useIssues } from '../hooks/useStore.js';

export default function ValidationPanel() {
  const schema = useSchema();
  const issues = useIssues(schema);
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  return (
    <div className="panel validation-panel">
      <div className="panel-head">
        <span>关系校验</span>
        <span className="panel-actions">
          <span className="badge err">{errors.length} 错误</span>
          <span className="badge warn">{warnings.length} 警告</span>
        </span>
      </div>
      <div className="issue-list">
        {issues.length === 0 && <div className="issue ok">✓ 没有发现问题</div>}
        {issues.map((i, idx) => (
          <div key={idx} className={'issue ' + i.level}>
            <span className="dot" />
            {i.message}
          </div>
        ))}
      </div>
    </div>
  );
}
