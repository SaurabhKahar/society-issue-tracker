import { useEffect, useState } from 'react';
import {
  getIssues, createIssue, updateIssueStatus, getStats, withdrawIssue, getProfile,
} from './api';
import Comments from './Comments';
import SocietyIssues from './SocietyIssues';
import Announcements from './Announcements';
import History from './History';
import Residents from './Residents';
import MyProfile from './MyProfile';
import ChangePassword from './ChangePassword';

const CATEGORIES = [
  ['water', 'Water'],
  ['electricity', 'Electricity'],
  ['lift', 'Lift'],
  ['security', 'Security'],
  ['cleaning', 'Cleaning'],
  ['other', 'Other'],
];

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  withdrawn: 'Withdrawn',
};

const PROFILE_FIELDS = ['full_name', 'flat_number', 'phone', 'resident_type', 'email'];

function isProfileComplete(profile) {
  return PROFILE_FIELDS.every((field) => profile[field]);
}

/* ---------- Help texts shown in the UI ---------- */
const ROLE_HELP = {
  admin: [
    'See every resident\'s issue on the All issues tab',
    'Change an issue\'s status (Open, In Progress, Resolved)',
    'Click a statistics box to filter the list',
    'Approve or reject new residents and view their details on the Residents tab',
    'Comment on any issue and check its History',
    'Post announcements and end them when they are over',
  ],
  resident: [
    'Report a new issue from the + Report issue tab',
    'Track your own issues and their status on My issues',
    'Click Me too on other residents\' issues in Society issues',
    'Withdraw your issue while it is still Open (a reason is required)',
    'Comment with the admin and check History on your issues',
    'Keep your details up to date on the My profile tab',
  ],
};

const TAB_HINTS = {
  password: {
    admin: 'Choose a strong password that you do not use anywhere else.',
    resident: 'Choose a strong password that you do not use anywhere else.',
  },
  mine: {
    admin: 'All issues reported in the society. Use the status dropdown in "Admin action" to update an issue.',
    resident: 'Issues you reported. You can withdraw an issue only while it is Open.',
  },
  society: {
    resident: 'Issues from other residents. Click "Me too" if you face the same problem.',
  },
  report: {
    resident: 'Describe the problem and where it is. The admin will see it right away.',
  },
  residents: {
    admin: 'New residents wait here. Check their name, flat and phone, then Approve or Reject. Nothing is deleted.',
  },
  profile: {
    resident: 'Only the society admin can see these details. Keep them up to date.',
  },
  past: {
    admin: 'Announcements that were ended or have expired. Read only.',
    resident: 'Announcements that were ended or have expired. Read only.',
  },
};

/* ---------- One issue card ---------- */
function IssueCard({ issue, user, onStatusChange, onWithdraw }) {
  const [showComments, setShowComments] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div className={`issue ${issue.status === 'withdrawn' ? 'withdrawn' : ''}`}>
      <div className="issue-top">
        <strong>{issue.title}</strong>
        <span className={`badge ${issue.status}`}>{STATUS_LABELS[issue.status]}</span>
      </div>

      <div className="issue-meta">
        <span className="tag">{issue.category}</span>
        {issue.location && <span className="tag">📍 {issue.location}</span>}
      </div>

      <p className="issue-desc">{issue.description}</p>

      {issue.status === 'withdrawn' && (
        <div className="withdraw-note">
          <strong>Withdrawn by {issue.reported_by}.</strong> Reason: {issue.withdraw_reason}
        </div>
      )}

      <small className="muted">
        Reported by {issue.reported_by} · {new Date(issue.created_at).toLocaleDateString()}
        {issue.me_too_count > 0 && ` · 👍 ${issue.me_too_count} affected`}
      </small>

      <div className="actions-box">
        {user.is_staff ? (
          <>
            <span className="role-tag admin">Admin action</span>
            {issue.status !== 'withdrawn' ? (
              <label className="action-field">
                Change status:
                <select
                  className="status-select"
                  value={issue.status}
                  onChange={(e) => onStatusChange(issue.id, e.target.value)}
                >
                  {Object.entries(STATUS_LABELS)
                    .filter(([value]) => value !== 'withdrawn')
                    .map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                </select>
              </label>
            ) : (
              <span className="muted">No action possible. Withdrawn by the resident.</span>
            )}
          </>
        ) : (
          <>
            <span className="role-tag resident">Your action</span>
            {issue.status === 'open' ? (
              <button className="btn-danger" onClick={() => onWithdraw(issue.id)}>
                Withdraw this issue
              </button>
            ) : (
              <span className="muted">
                No action available. Issue is {STATUS_LABELS[issue.status]}.
              </span>
            )}
          </>
        )}
      </div>

      <div className="view-row">
        <button className="btn-link" onClick={() => setShowHistory(!showHistory)}>
          {showHistory ? 'Hide history' : '🕒 History'}
        </button>
        <button className="btn-link" onClick={() => setShowComments(!showComments)}>
          {showComments ? 'Hide comments' : '💬 Comments'}
        </button>
      </div>

      {showHistory && <History issue={issue} token={user.token} />}
      {showComments && <Comments issueId={issue.id} token={user.token} />}
    </div>
  );
}

/* ---------- Main screen ---------- */
function Dashboard({ user, onLogout, onUserUpdate }) {
  const [issues, setIssues] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('other');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [tab, setTab] = useState('mine');
  const [showHelp, setShowHelp] = useState(false);
  const [profileIncomplete, setProfileIncomplete] = useState(false);

  const role = user.is_staff ? 'admin' : 'resident';

  useEffect(() => {
    getIssues(user.token)
      .then(setIssues)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user.token]);

  useEffect(() => {
    if (user.is_staff) {
      getStats(user.token)
        .then(setStats)
        .catch((err) => setError(err.message));
    } else {
      getProfile(user.token)
        .then((p) => setProfileIncomplete(!isProfileComplete(p)))
        .catch(() => {});
    }
  }, [user.token, user.is_staff]);

  function changeTab(newTab) {
    setError('');
    setSuccess('');
    setTab(newTab);
  }

  async function handleStatusChange(id, newStatus) {
    setError('');
    try {
      await updateIssueStatus(user.token, id, newStatus);
      setIssues(await getIssues(user.token));
      setStats(await getStats(user.token));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleWithdraw(id) {
    const reason = window.prompt('Why are you withdrawing this issue?');
    if (reason === null) return;
    if (!reason.trim()) {
      setError('Please give a reason to withdraw an issue.');
      return;
    }
    setError('');
    try {
      await withdrawIssue(user.token, id, reason);
      setIssues(await getIssues(user.token));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await createIssue(user.token, { title, description, category, location });
      setTitle('');
      setDescription('');
      setCategory('other');
      setLocation('');
      setIssues(await getIssues(user.token));
      setSuccess('Issue submitted successfully!');
      setTimeout(() => setSuccess(''), 3000);
      setTab('mine');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const filteredIssues = issues.filter((issue) => {
    const matchesSearch = `${issue.title} ${issue.location}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || issue.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || issue.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const showIssueList = tab === 'mine';
  const hint = TAB_HINTS[tab] && TAB_HINTS[tab][role];

  return (
    <>
      <nav className="navbar">
        <span className="brand">🏢 Society Issue Tracker & Announcements</span>
        <div className="nav-right">
          <span className="user-chip">
            {user.username} · {user.is_staff ? 'Admin' : 'Resident'}
          </span>
          <button className="btn-light" onClick={() => changeTab('password')}>
            🔑 Password
          </button>
          <button className="btn-light" onClick={onLogout}>Log out</button>
        </div>
      </nav>

      <div className="tabs">
        <button
          className={tab === 'mine' ? 'tab active' : 'tab'}
          onClick={() => changeTab('mine')}
        >
          {user.is_staff ? 'All issues' : 'My issues'}
        </button>
        {!user.is_staff && (
          <>
            <button
              className={tab === 'society' ? 'tab active' : 'tab'}
              onClick={() => changeTab('society')}
            >
              Society issues
            </button>
            <button
              className={tab === 'report' ? 'tab active' : 'tab'}
              onClick={() => changeTab('report')}
            >
              + Report issue
            </button>
            <button
              className={tab === 'profile' ? 'tab active' : 'tab'}
              onClick={() => changeTab('profile')}
            >
              My profile
            </button>
          </>
        )}
        {user.is_staff && (
          <button
            className={tab === 'residents' ? 'tab active' : 'tab'}
            onClick={() => changeTab('residents')}
          >
            Residents
          </button>
        )}
        <button
          className={tab === 'past' ? 'tab active' : 'tab'}
          onClick={() => changeTab('past')}
        >
          Past announcements
        </button>
      </div>

      <main className="container">
        {!user.is_staff && profileIncomplete && tab !== 'profile' && (
          <div className="banner-warn">
            <span>Please complete your profile so the admin can verify you.</span>
            <button className="btn-outline" onClick={() => changeTab('profile')}>
              Complete profile
            </button>
          </div>
        )}

        <div className="hint-bar">
          <span>ℹ️ {hint}</span>
          <button className="btn-link" onClick={() => setShowHelp(!showHelp)}>
            {showHelp ? 'Close' : 'What can I do?'}
          </button>
        </div>

        {showHelp && (
          <div className="help-box">
            <strong>As {user.is_staff ? 'an admin' : 'a resident'} you can:</strong>
            <ul>
              {ROLE_HELP[role].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        <Announcements
          token={user.token}
          isStaff={user.is_staff}
          view={tab === 'past' ? 'past' : 'active'}
        />
        {success && <p className="success banner">{success}</p>}
        {error && tab !== 'report' && <p className="error">{error}</p>}

        {user.is_staff && stats && tab === 'mine' && (
          <div className="stats">
            <div className="stat clickable" onClick={() => setStatusFilter('all')}>
              <strong>{stats.total}</strong><span>Total</span>
            </div>
            <div className="stat open clickable" onClick={() => setStatusFilter('open')}>
              <strong>{stats.open}</strong><span>Open</span>
            </div>
            <div className="stat in_progress clickable" onClick={() => setStatusFilter('in_progress')}>
              <strong>{stats.in_progress}</strong><span>In Progress</span>
            </div>
            <div className="stat resolved clickable" onClick={() => setStatusFilter('resolved')}>
              <strong>{stats.resolved}</strong><span>Resolved</span>
            </div>
            <div className="stat withdrawn clickable" onClick={() => setStatusFilter('withdrawn')}>
              <strong>{stats.withdrawn}</strong><span>Withdrawn</span>
            </div>
          </div>
        )}

        {!user.is_staff && tab === 'report' && (
          <section className="panel">
            <h2>Report a new issue</h2>
            <form onSubmit={handleSubmit}>
              <input
                placeholder="Title (e.g. Lift not working)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                placeholder="Describe the problem"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <input
                placeholder="Location (e.g. Flat B-204, Parking, Lift 2)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
              {error && <p className="error">{error}</p>}
              <button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit issue'}
              </button>
            </form>
          </section>
        )}

        {!user.is_staff && tab === 'society' && <SocietyIssues token={user.token} />}

        {!user.is_staff && tab === 'profile' && (
          <MyProfile
            token={user.token}
            onSaved={(p) => setProfileIncomplete(!isProfileComplete(p))}
          />
        )}

        {user.is_staff && tab === 'residents' && <Residents token={user.token} />}
        
        {tab === 'password' && (
          <ChangePassword token={user.token} onDone={onUserUpdate} />
        )}
        
        {showIssueList && (
          <section className="panel">
            <h2>{user.is_staff ? 'All issues' : 'My issues'}</h2>

            <div className="filters">
              <input
                placeholder="Search by title or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="all">All categories</option>
                {CATEGORIES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            {loading && <p className="muted">Loading issues...</p>}
            {!loading && issues.length === 0 && (
              <p className="muted">No issues yet.</p>
            )}
            {!loading && issues.length > 0 && filteredIssues.length === 0 && (
              <p className="muted">No issues match your search or filters.</p>
            )}

            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                user={user}
                onStatusChange={handleStatusChange}
                onWithdraw={handleWithdraw}
              />
            ))}
          </section>
        )}
      </main>
    </>
  );
}

export default Dashboard;