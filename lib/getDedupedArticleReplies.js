/**
 * Keep the first eligible occurrence of each reply, in source order.
 * Both ListArticles and ListReplies expose articleReplies on their nodes.
 */
export default function getDedupedArticleReplies(
  searchResult,
  existingReplyIds,
  { fallbackReplies = [], userId } = {}
) {
  const seen = new Set(existingReplyIds);
  const replies = [];

  function add(articleReply) {
    const { replyId, status, user } = articleReply;
    if (status !== 'NORMAL' || (userId && user?.id !== userId)) return;
    if (seen.has(replyId)) return;
    seen.add(replyId);
    replies.push(articleReply);
  }

  searchResult?.edges?.forEach(({ node }) => node.articleReplies.forEach(add));
  fallbackReplies.forEach(add);
  return replies;
}
