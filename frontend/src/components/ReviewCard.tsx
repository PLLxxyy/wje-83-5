import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ReviewWithDetails, CommentWithDetails } from '../types';
import { reviewAPI } from '../api';
import { useAuth } from '../context/AuthContext';

interface ReviewCardProps {
  review: ReviewWithDetails;
  onUpdate?: () => void;
}

export default function ReviewCard({ review, onUpdate }: ReviewCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentWithDetails[]>([]);
  const [commentCount, setCommentCount] = useState(0);
  const [commentContent, setCommentContent] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: number; username: string } | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (showComments) {
      loadComments();
    }
  }, [showComments]);

  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const res = await reviewAPI.getComments(review.id);
      setComments(res.data.comments);
      setCommentCount(res.data.total);
    } catch (err: any) {
      console.error('加载评论失败:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await reviewAPI.like(review.id);
      onUpdate?.();
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败');
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await reviewAPI.favorite(review.id);
      onUpdate?.();
    } catch (err: any) {
      alert(err.response?.data?.error || '操作失败');
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim()) {
      alert('请填写举报原因');
      return;
    }
    try {
      await reviewAPI.report(review.id, reportReason);
      alert('举报已提交');
      setShowReportModal(false);
      setReportReason('');
    } catch (err: any) {
      alert(err.response?.data?.error || '举报失败');
    }
  };

  const handleSubmitComment = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!commentContent.trim()) {
      alert('评论内容不能为空');
      return;
    }
    setSubmittingComment(true);
    try {
      const res = await reviewAPI.createComment(review.id, { content: commentContent });
      setComments([...comments, res.data.comment]);
      setCommentCount(commentCount + 1);
      setCommentContent('');
    } catch (err: any) {
      alert(err.response?.data?.error || '评论失败');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSubmitReply = async (parentId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!replyContent.trim()) {
      alert('回复内容不能为空');
      return;
    }
    setSubmittingComment(true);
    try {
      const res = await reviewAPI.createComment(review.id, { content: replyContent, parent_id: parentId });
      setComments([...comments, res.data.comment]);
      setCommentCount(commentCount + 1);
      setReplyTo(null);
      setReplyContent('');
    } catch (err: any) {
      alert(err.response?.data?.error || '回复失败');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('确定要删除这条评论吗？')) {
      return;
    }
    try {
      await reviewAPI.deleteComment(review.id, commentId);
      const deletedIds = new Set<number>();
      deletedIds.add(commentId);
      let changed = true;
      while (changed) {
        changed = false;
        comments.forEach(c => {
          if (c.parent_id && deletedIds.has(c.parent_id) && !deletedIds.has(c.id)) {
            deletedIds.add(c.id);
            changed = true;
          }
        });
      }
      const remaining = comments.filter(c => !deletedIds.has(c.id));
      setComments(remaining);
      setCommentCount(remaining.length);
    } catch (err: any) {
      alert(err.response?.data?.error || '删除失败');
    }
  };

  const images = JSON.parse(review.images || '[]');
  const videos = JSON.parse(review.videos || '[]');

  const topLevelComments = comments.filter(c => !c.parent_id);
  const getReplies = (parentId: number) => comments.filter(c => c.parent_id === parentId);

  return (
    <div className="review-card">
      <div className="review-header">
        <div className="avatar">
          {review.user_avatar ? (
            <img src={review.user_avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            review.username.charAt(0).toUpperCase()
          )}
        </div>
        <div className="review-user-info">
          <div className="username">{review.username}</div>
          <div className="time">{new Date(review.created_at).toLocaleString('zh-CN')}</div>
        </div>
      </div>

      <Link to={`/concert/${review.concert_id}`}>
        <div className="review-concert">
          <div className="artist">{review.artist}</div>
          <div className="venue">{review.venue} · {new Date(review.concert_date).toLocaleDateString('zh-CN')}</div>
        </div>
      </Link>

      <div className="review-overall">
        <span className="overall-label">综合评分</span>
        <span className="overall-value">{review.overall_score.toFixed(1)}</span>
      </div>

      <div className="review-scores">
        <div className="score-item">
          <span className="label">音响效果</span>
          <span className="value">{review.sound_score}</span>
        </div>
        <div className="score-item">
          <span className="label">舞台设计</span>
          <span className="value">{review.stage_score}</span>
        </div>
        <div className="score-item">
          <span className="label">现场气氛</span>
          <span className="value">{review.atmosphere_score}</span>
        </div>
        <div className="score-item">
          <span className="label">票价值不值</span>
          <span className="value">{review.value_score}</span>
        </div>
      </div>

      <p className="review-content">{review.content}</p>

      {images.length > 0 && (
        <div className="review-media">
          {images.slice(0, 9).map((img: string, i: number) => (
            <img key={i} src={img} alt="" />
          ))}
        </div>
      )}

      {videos.length > 0 && (
        <div className="review-media">
          {videos.slice(0, 3).map((video: string, i: number) => (
            <video key={i} src={video} controls />
          ))}
        </div>
      )}

      <div className="review-actions">
        <button 
          className={`action-btn ${review.is_liked ? 'active' : ''}`}
          onClick={handleLike}
        >
          ❤️ {review.likes_count}
        </button>
        <button 
          className={`action-btn ${review.is_favorited ? 'active favorited' : ''}`}
          onClick={handleFavorite}
        >
          ⭐ {review.favorites_count}
        </button>
        <button 
          className="action-btn"
          onClick={() => setShowComments(!showComments)}
        >
          💬 {commentCount}
        </button>
        <button className="action-btn" onClick={() => setShowReportModal(true)}>
          🚩 举报
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          <div className="comments-header">
            <span className="comments-title">评论 ({commentCount})</span>
          </div>

          <div className="comment-input-area">
            <textarea
              className="comment-input"
              placeholder={user ? '写下你的评论...' : '请先登录后评论'}
              value={commentContent}
              onChange={e => setCommentContent(e.target.value)}
              rows={3}
              disabled={!user}
            />
            <div className="comment-input-actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={handleSubmitComment}
                disabled={submittingComment || !commentContent.trim()}
              >
                {submittingComment ? '发送中...' : '发表评论'}
              </button>
            </div>
          </div>

          {loadingComments ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : topLevelComments.length === 0 ? (
            <div className="empty-comments">暂无评论，快来抢沙发吧～</div>
          ) : (
            <div className="comments-list">
              {topLevelComments.map(comment => (
                <div key={comment.id} className="comment-item">
                  <div className="comment-avatar">
                    {comment.user_avatar ? (
                      <img src={comment.user_avatar} alt="" />
                    ) : (
                      comment.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="comment-content-wrap">
                    <div className="comment-meta">
                      <span className="comment-username">{comment.username}</span>
                      <span className="comment-time">{new Date(comment.created_at).toLocaleString('zh-CN')}</span>
                    </div>
                    <div className="comment-text">{comment.content}</div>
                    <div className="comment-actions">
                      <button
                        className="comment-action-btn"
                        onClick={() => {
                          if (!user) {
                            navigate('/login');
                            return;
                          }
                          setReplyTo({ id: comment.id, username: comment.username });
                          setReplyContent('');
                        }}
                      >
                        回复
                      </button>
                      {user && user.id === comment.user_id && (
                        <button
                          className="comment-action-btn delete"
                          onClick={() => handleDeleteComment(comment.id)}
                        >
                          删除
                        </button>
                      )}
                    </div>

                    {replyTo && replyTo.id === comment.id && (
                      <div className="reply-input-area">
                        <div className="reply-to-info">回复 @{replyTo.username}：</div>
                        <textarea
                          className="comment-input"
                          placeholder="写下你的回复..."
                          value={replyContent}
                          onChange={e => setReplyContent(e.target.value)}
                          rows={2}
                        />
                        <div className="comment-input-actions">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setReplyTo(null)}
                          >
                            取消
                          </button>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSubmitReply(comment.id)}
                            disabled={submittingComment || !replyContent.trim()}
                          >
                            {submittingComment ? '发送中...' : '回复'}
                          </button>
                        </div>
                      </div>
                    )}

                    {getReplies(comment.id).length > 0 && (
                      <div className="replies-list">
                        {getReplies(comment.id).map(reply => (
                          <div key={reply.id} className="reply-item">
                            <div className="comment-avatar small">
                              {reply.user_avatar ? (
                                <img src={reply.user_avatar} alt="" />
                              ) : (
                                reply.username.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="comment-content-wrap">
                              <div className="comment-meta">
                                <span className="comment-username">{reply.username}</span>
                                {reply.reply_to_username && (
                                  <span className="reply-to">回复 @{reply.reply_to_username}</span>
                                )}
                                <span className="comment-time">
                                  {new Date(reply.created_at).toLocaleString('zh-CN')}
                                </span>
                              </div>
                              <div className="comment-text">{reply.content}</div>
                              <div className="comment-actions">
                                <button
                                  className="comment-action-btn"
                                  onClick={() => {
                                    if (!user) {
                                      navigate('/login');
                                      return;
                                    }
                                    setReplyTo({ id: comment.id, username: reply.username });
                                    setReplyContent('');
                                  }}
                                >
                                  回复
                                </button>
                                {user && user.id === reply.user_id && (
                                  <button
                                    className="comment-action-btn delete"
                                    onClick={() => handleDeleteComment(reply.id)}
                                  >
                                    删除
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">举报评价</h3>
            <div className="form-group">
              <label>举报原因</label>
              <textarea 
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
                rows={4}
                placeholder="请描述举报原因..."
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowReportModal(false)}>取消</button>
              <button className="btn btn-danger" onClick={handleReport}>提交举报</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
