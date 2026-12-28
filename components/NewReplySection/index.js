import { useCallback, useContext, useMemo } from 'react';
import { useMutation, useQuery } from '@apollo/react-hooks';
import gql from 'graphql-tag';
import { t } from 'ttag';

import Dialog from '@material-ui/core/Dialog';
import useMediaQuery from '@material-ui/core/useMediaQuery';

import useCurrentUser from 'lib/useCurrentUser';
import Desktop from './Desktop';
import Mobile from './Mobile';
import { Card, CardContent } from 'components/Card';
import getDedupedArticleReplies from 'lib/getDedupedArticleReplies';
import RelatedReplies from 'components/RelatedReplies';
import ReplyFormContext, { withReplyFormContext } from './ReplyForm/context';
import ReplySearchContext, {
  withReplySearchContext,
} from './ReplySearch/context';

const RelatedArticleData = gql`
  fragment RelatedArticleData on Article {
    # No kNN (embedding) here: this fragment is in LOAD_ARTICLE, which every
    # visitor's article page runs, while only logged-in users see this section.
    relatedArticles(filter: { replyCount: { GT: 0 } }) {
      edges {
        node {
          id
          articleReplies {
            ...RelatedArticleReplyData
          }
        }
      }
    }
  }
  ${RelatedReplies.fragments.RelatedArticleReplyData}
`;

// The article page already has the IDs. Fetch each companion's replies
// once when the editor opens, without expanding the public page query.
const COOCCURRING_REPLIES = gql`
  query CooccurringReplies($ids: [ID!]!, $first: Int!) {
    ListArticles(filter: { ids: $ids }, first: $first) {
      edges {
        node {
          id
          articleReplies {
            ...RelatedArticleReplyData
          }
        }
      }
    }
  }
  ${RelatedReplies.fragments.RelatedArticleReplyData}
`;

const CREATE_REPLY = gql`
  mutation CreateReplyInArticlePage(
    $articleId: String!
    $text: String!
    $type: ReplyTypeEnum!
    $reference: String
  ) {
    CreateReply(
      articleId: $articleId
      text: $text
      type: $type
      reference: $reference
    ) {
      id
    }
  }
`;

const CONNECT_REPLY = gql`
  mutation ConnectReplyInArticlePage($articleId: String!, $replyId: String!) {
    CreateArticleReply(articleId: $articleId, replyId: $replyId) {
      articleId
    }
  }
`;

const withContext = f => withReplyFormContext(withReplySearchContext(f));

const NewReplySection = withContext(
  ({
    article,
    existingReplyIds,
    relatedArticles,
    onSubmissionComplete,
    onError,
    onClose,
  }) => {
    const { fields, handlers } = useContext(ReplyFormContext);
    const currentUser = useCurrentUser();
    const { currentUserOnly } = useContext(ReplySearchContext);
    // NewReplySection is not server-rendered, thus we can use useMediaQuery
    const isDesktop = useMediaQuery(theme => theme.breakpoints.up('sm'));

    const [createReply, { loading: creatingReply }] = useMutation(
      CREATE_REPLY,
      {
        refetchQueries: ['LoadArticlePage', 'UserForUpgradeDialog'],
        awaitRefetchQueries: true,
        onCompleted() {
          onSubmissionComplete(); // Notify upper component of submission
          handlers.clear();
          onClose();
        },
        onError,
      }
    );
    const [connectReply, { loading: connectingReply }] = useMutation(
      CONNECT_REPLY,
      {
        refetchQueries: ['LoadArticlePage'],
        awaitRefetchQueries: true,
        onCompleted() {
          onSubmissionComplete(); // Notify upper component of submission
          handlers.clear();
          onClose();
        },
        onError,
      }
    );

    const handleSubmit = useCallback(
      e => {
        const { replyType: type, reference, text } = fields;
        e.preventDefault(); // prevent reload
        if (creatingReply) return;

        const trimmedText = text.trim();
        if (trimmedText.length === 0) {
          alert(t`Please provide reply text.`);
          return;
        }

        createReply({
          variables: {
            type,
            reference,
            text: trimmedText,
            articleId: article.id,
          },
        });
      },
      [createReply, fields, article.id, creatingReply]
    );

    const companionIds = useMemo(() => {
      const ids = new Set();
      article.cooccurrences?.forEach(({ articles }) => {
        articles.forEach(({ id }) => ids.add(id));
      });
      ids.delete(article.id);
      return Array.from(ids);
    }, [article.id, article.cooccurrences]);

    const { data: companions, loading } = useQuery(COOCCURRING_REPLIES, {
      variables: { ids: companionIds, first: companionIds.length },
      skip: !currentUser || !companionIds.length,
    });

    if (!currentUser) {
      return <p>{t`Please login first.`}</p>;
    }

    // Apollo may keep the previous article's data during navigation.
    const companionEdges =
      !loading && companionIds.length ? companions?.ListArticles?.edges : [];
    const relatedArticleReplies = getDedupedArticleReplies(
      {
        edges: [...(companionEdges || []), ...(relatedArticles?.edges || [])],
      },
      existingReplyIds,
      { userId: currentUserOnly ? currentUser.id : undefined }
    );

    const handleConnect = reply => {
      connectReply({ variables: { articleId: article.id, replyId: reply.id } });
    };

    const sharedProps = {
      relatedArticleReplies,
      handleSubmit,
      handleConnect,
      connectingReply,
      creatingReply,
      existingReplyIds,
    };

    return (
      <form onSubmit={handleSubmit}>
        {/* prevent chrome auto submit behavior when 'Enter' pressed */}
        <button type="submit" disabled hidden />
        {isDesktop ? (
          <Card>
            <CardContent style={{ paddingTop: 8 }}>
              <Desktop {...sharedProps} />
            </CardContent>
          </Card>
        ) : (
          <Dialog fullScreen open>
            <Mobile onClose={onClose} article={article} {...sharedProps} />
          </Dialog>
        )}
      </form>
    );
  }
);

NewReplySection.fragments = {
  RelatedArticleData,
};

export default NewReplySection;
