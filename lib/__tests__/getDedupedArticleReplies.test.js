import getDedupedArticleReplies from '../getDedupedArticleReplies';

describe('getDedupedArticleReplies', () => {
  it('handles when searchResults are not loaded yet', () => {
    expect(getDedupedArticleReplies(undefined, [])).toMatchInlineSnapshot(
      `Array []`
    );
  });

  it('correctly formats articleReplies and removes existing reply id', () => {
    const searchResult = {
      edges: [
        {
          node: {
            articleReplies: [
              { status: 'NORMAL', articleId: 'a1', replyId: 'r1' },
              { status: 'NORMAL', articleId: 'a1', replyId: 'r2' }, // filtered out by existingReplyIds
            ],
          },
        },
        {
          node: {
            articleReplies: [
              { status: 'NORMAL', articleId: 'a2', replyId: 'r1' }, // filtered out because a1-r1 has been included
              { status: 'NORMAL', articleId: 'a2', replyId: 'r2' }, // filtered out by existingReplyIds
            ],
          },
        },
      ],
    };

    const existingReplyIds = ['r2'];

    expect(getDedupedArticleReplies(searchResult, existingReplyIds))
      .toMatchInlineSnapshot(`
      Array [
        Object {
          "articleId": "a1",
          "replyId": "r1",
          "status": "NORMAL",
        },
      ]
    `);
  });

  it('keeps matching search hits ahead of suggestions and filters before deduplication', () => {
    const hit = { replyId: 'hit', status: 'NORMAL', user: { id: 'me' } };
    const suggestion = { ...hit, replyId: 'suggestion' };
    const articleReplies = [
      { ...hit, user: { id: 'someone-else' } },
      hit,
      { ...suggestion, status: 'DELETED' },
    ];
    expect(
      getDedupedArticleReplies({ edges: [{ node: { articleReplies } }] }, [], {
        fallbackReplies: [suggestion, hit],
        userId: 'me',
      })
    ).toEqual([hit, suggestion]);
  });
});
