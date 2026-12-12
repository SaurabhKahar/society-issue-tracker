import { useEffect, useState } from 'react';
import { getComments, createComment } from './api';

function Comments({ issueId, token }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getComments(token, issueId)
      .then(setComments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, issueId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setError('');
    try {
      await createComment(token, issueId, text);
      setText('');
      setComments(await getComments(token, issueId));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="comments">
      {loading && <p className="muted">Loading comments...</p>}
      {!loading && comments.length === 0 && (
        <p className="muted">No comments yet. Start the conversation!</p>
      )}

      {comments.map((comment) => (
        <div
          key={comment.id}
          className={`comment ${comment.author_is_staff ? 'staff' : ''}`}
        >
          <strong>
            {comment.author}
            {comment.author_is_staff ? ' (admin)' : ''}
          </strong>
          <p>{comment.text}</p>
          <small>{new Date(comment.created_at).toLocaleString()}</small>
        </div>
      ))}

      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          placeholder="Write a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Send</button>
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default Comments;