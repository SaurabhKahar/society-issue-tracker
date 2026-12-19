import { useEffect, useState } from 'react';

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  urgent: 'Urgent',
};

function IssueControls({ issue, statusLabels, onStatusChange, onUpdate }) {
  const [assigned, setAssigned] = useState(issue.assigned_to);

  useEffect(() => {
    setAssigned(issue.assigned_to);
  }, [issue.assigned_to]);

  const changed = assigned.trim() !== issue.assigned_to;

  function handleAssign(event) {
    event.preventDefault();
    onUpdate(issue.id, { assigned_to: assigned.trim() });
  }

  return (
    <div className="controls-grid">
      <label className="control">
        <span>Status</span>
        <select
          value={issue.status}
          onChange={(e) => onStatusChange(issue.id, e.target.value)}
        >
          {Object.entries(statusLabels)
            .filter(([value]) => value !== 'withdrawn')
            .map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
        </select>
      </label>

      <label className="control">
        <span>Priority</span>
        <select
          value={issue.priority}
          onChange={(e) => onUpdate(issue.id, { priority: e.target.value })}
        >
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      <form className="control control-wide" onSubmit={handleAssign}>
        <span>Assigned to</span>
        <div className="assign-row">
          <input
            placeholder="e.g. Plumber: Ramesh"
            value={assigned}
            maxLength={100}
            onChange={(e) => setAssigned(e.target.value)}
          />
          <button type="submit" disabled={!changed}>Save</button>
        </div>
      </form>
    </div>
  );
}

export default IssueControls;