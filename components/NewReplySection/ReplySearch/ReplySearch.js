import { useContext } from 'react';
import { useQuery } from '@apollo/react-hooks';
import gql from 'graphql-tag';
import { t } from 'ttag';

import getDedupedArticleReplies from 'lib/getDedupedArticleReplies';
import RelatedReplies from '../../RelatedReplies';
import ReplySearchContext, { FILTERS } from './context';
import ArticleReply from 'components/ArticleReply';
import useCurrentUser from 'lib/useCurrentUser';

const SEARCH = gql`
  query SearchArticleAndReply($query: String!) {
    ListReplies(
      filter: { moreLikeThis: { like: $query, minimumShouldMatch: "0" } }
      orderBy: { _score: DESC }
      first: 25
    ) {
      edges {
        node {
          id
          articleReplies {
            user {
              id
            }
            ...RelatedArticleReplyData
          }
        }
      }
    }
    ListArticles(
      filter: {
        moreLikeThis: { like: $query, minimumShouldMatch: "0" }
        replyCount: { GT: 1 }
      }
      orderBy: { _score: DESC }
      first: 25
    ) {
      edges {
        node {
          articleReplies {
            status
            user {
              id
            }
            article {
              id
              text
            }
            ...ArticleReplyData
          }
        }
      }
    }
  }
  ${ArticleReply.fragments.ArticleReplyData}
  ${RelatedReplies.fragments.RelatedArticleReplyData}
`;

/**
 * @param {function} props.onConnect - Connect reply handler. (replyId) => undefined
 * @param {boolean} props.disabled - Disable all connect buttons if true
 * @param {string[]} props.existingReplyIds
 */
function ReplySearch({
  relatedArticleReplies = [],
  onConnect = () => {},
  disabled = false,
  existingReplyIds = [],
  actionText = '',
}) {
  const currentUser = useCurrentUser();
  const { search, filter, currentUserOnly } = useContext(ReplySearchContext);
  const { loading, data, variables } = useQuery(SEARCH, {
    variables: { query: search },
    skip: !search,
  });

  const source = [FILTERS.ALL_REPLIES, FILTERS.MY_REPLIES].includes(filter)
    ? data?.ListReplies
    : data?.ListArticles;

  const articleReplies = getDedupedArticleReplies(
    search ? source : undefined,
    existingReplyIds,
    {
      fallbackReplies: relatedArticleReplies,
      userId: currentUserOnly ? currentUser?.id : undefined,
    }
  );

  if (currentUserOnly && !currentUser) return null;

  return (
    <>
      {loading && (
        <p>{t`Searching for messages and replies containing “${variables.query}”...`}</p>
      )}
      {articleReplies.length ? (
        <RelatedReplies
          onConnect={onConnect}
          relatedArticleReplies={articleReplies}
          disabled={disabled}
          actionText={actionText}
        />
      ) : (
        !loading && <div>{`- 找無${search}相關的回覆與文章 -`}</div>
      )}
    </>
  );
}

export default ReplySearch;
