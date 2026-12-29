import { act, create } from 'react-test-renderer';
import { useQuery } from '@apollo/react-hooks';
import NewReplySection from '..';
import Desktop from '../Desktop';

jest.mock('@apollo/react-hooks', () => ({
  useQuery: jest.fn(),
  useMutation: () => [jest.fn(), {}],
}));
jest.mock('lib/useCurrentUser', () => () => ({ id: 'me' }));
jest.mock('@material-ui/core/useMediaQuery', () => () => true);
jest.mock('../Desktop', () => () => null);
jest.mock('../Mobile', () => () => null);

const current = { id: 'current' };
const companion = { id: 'companion' };
const shared = { articleId: 'companion', replyId: 'shared', status: 'NORMAL' };
const similar = {
  articleId: 'similar',
  replyId: 'similar-only',
  status: 'NORMAL',
};

function renderSuggestions(cooccurrences) {
  const articleReplies = [similar, { ...shared, articleId: 'similar' }];
  let tree;
  act(() => {
    tree = create(
      <NewReplySection
        article={{ ...current, cooccurrences }}
        relatedArticles={{ edges: [{ node: { articleReplies } }] }}
        existingReplyIds={['existing']}
      />
    );
  });
  const { relatedArticleReplies } = tree.root.findByType(Desktop).props;
  tree.unmount();
  return relatedArticleReplies;
}

it('loads distinct companions and prefers their replies over similar articles', () => {
  const only = { ...shared, replyId: 'companion-only' };
  const articleReplies = [
    shared,
    { ...shared, replyId: 'existing' },
    { ...shared, replyId: 'blocked', status: 'BLOCKED' },
    only,
  ];
  useQuery.mockReturnValue({
    data: {
      ListArticles: { edges: [{ node: { ...companion, articleReplies } }] },
    },
  });

  expect(
    renderSuggestions([
      { articles: [current, companion] },
      { articles: [companion, current, { id: 'another' }] },
    ])
  ).toEqual([shared, only, similar]);
  expect(useQuery).toHaveBeenLastCalledWith(expect.anything(), {
    variables: { ids: ['companion', 'another'], first: 2 },
    skip: false,
  });
});

it('keeps similar replies without querying when there are no other articles', () => {
  useQuery.mockReturnValue({});
  expect(renderSuggestions([{ articles: [current] }])).toEqual([
    similar,
    { ...shared, articleId: 'similar' },
  ]);
  expect(useQuery).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ skip: true })
  );
});
