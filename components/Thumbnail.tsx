import { useEffect, useRef, useState } from 'react';
import gql from 'graphql-tag';
import { t } from 'ttag';
import { makeStyles } from '@material-ui/core/styles';
import AudiotrackIcon from '@material-ui/icons/Audiotrack';
import { ThumbnailArticleDataFragment } from 'typegen/graphql';
import cx from 'clsx';

import { ellipsis } from 'lib/text';

const useStyles = makeStyles(() => ({
  thumbnail: {
    maxWidth: '100%',
    maxHeight: '8em', // So that image don't take too much space (more than replies)
  },
  audio: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25em',
  },
}));

function NoVideoPreview({ className }: { className?: string }) {
  return (
    <span className={className}>
      {t`A video` + ` (${t`Preview not supported yet`})`}
    </span>
  );
}

type VideoThumbnailProps = {
  src: string;
  className: string;
};

/**
 * The THUMBNAIL of a video is a JPEG still. Until the API serves it, the URL points to the
 * video file itself, which an <img> cannot show; in that case fall back to the text.
 */
function VideoThumbnail({ src, className }: VideoThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // An <img> rendered on the server can fail before React attaches onError.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return <NoVideoPreview className={className} />;

  return (
    <img
      ref={imgRef}
      className={className}
      src={src}
      alt={t`A video`}
      onError={() => setFailed(true)}
    />
  );
}

type Props = {
  article: ThumbnailArticleDataFragment;
  className?: string;
};

function Thumbnail({
  article,
  className /* for the thumbnail, or the text and icon that stand in for it */,
}: Props) {
  const classes = useStyles();
  const thumbnailCls = cx(classes.thumbnail, className);

  switch (article.articleType) {
    case 'IMAGE': {
      const altText = ellipsis(article.text || '', { wordCount: 40 });
      return (
        <img
          className={thumbnailCls}
          src={article.thumbnailUrl}
          alt={altText}
        />
      );
    }
    case 'VIDEO':
      return !article.thumbnailUrl ? (
        <NoVideoPreview className={className} />
      ) : (
        <VideoThumbnail
          key={article.thumbnailUrl}
          src={article.thumbnailUrl}
          className={thumbnailCls}
        />
      );
    // Lists do not play audio; the original is on the article page.
    case 'AUDIO':
      return (
        <span className={cx(classes.audio, className)}>
          <AudiotrackIcon fontSize="small" aria-hidden />
          {t`An audio`}
        </span>
      );
  }

  return null;
}

Thumbnail.fragments = {
  ThumbnailArticleData: gql`
    fragment ThumbnailArticleData on Article {
      articleType
      text
      thumbnailUrl: attachmentUrl(variant: THUMBNAIL)
    }
  `,
};

export default Thumbnail;
