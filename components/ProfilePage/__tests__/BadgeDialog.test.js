import { renderToStaticMarkup } from 'react-dom/server';
import { BadgeDescription } from '../BadgeDialog';

function render(description) {
  return renderToStaticMarkup(<BadgeDescription description={description} />);
}

describe('BadgeDescription', () => {
  it('handles empty or missing descriptions', () => {
    expect(render('')).toBe('');
    expect(render(null)).toBe('');
    expect(render(undefined)).toBe('');
  });

  it('renders newlines, bare domains and explicit links in plain text', () => {
    expect(render('簡介\r\n認證 (www.example.org)\nhttps://cofacts.tw/')).toBe(
      '簡介<br/>認證 (<a href="https://www.example.org">www.example.org</a>)<br/><a href="https://cofacts.tw/">https://cofacts.tw/</a>'
    );
  });

  it('preserves labelled links and breaks without copying other attributes', () => {
    expect(
      render(
        '簡介<br><a href="https://example.org/?a=1&amp;b=2" style="color:red">課程連結</a><br />申請'
      )
    ).toBe(
      '簡介<br/><a href="https://example.org/?a=1&amp;b=2">課程連結</a><br/>申請'
    );
  });

  it('preserves breaks in legacy labels without nesting links', () => {
    expect(
      render('<a href="https://example.org">課程<br>https://cofacts.tw</a>')
    ).toBe('<a href="https://example.org">課程<br/>https://cofacts.tw</a>');
  });

  it('preserves label newlines when a non-web link becomes plain text', () => {
    expect(
      render('<a href="data:text/plain,example">第一行\r\n第二行</a>')
    ).toBe('第一行<br/>第二行');
  });

  it('keeps text between adjacent links and preserves explicit HTTP URLs', () => {
    expect(
      render(
        "<a href='http://example.org'>甲</a>及<a href='https://cofacts.tw'>乙</a>。"
      )
    ).toBe(
      '<a href="http://example.org">甲</a>及<a href="https://cofacts.tw">乙</a>。'
    );
  });

  it('escapes other markup and keeps only the label for non-web links', () => {
    expect(
      render('<b>注意</b> <a href="data:text/plain,example">文字</a>')
    ).toBe('&lt;b&gt;注意&lt;/b&gt; 文字');
  });
});
