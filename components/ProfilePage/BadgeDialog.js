import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Button from '@material-ui/core/Button';
import CircularProgress from '@material-ui/core/CircularProgress';
import Typography from '@material-ui/core/Typography';
import { makeStyles } from '@material-ui/core/styles';
import { t } from 'ttag';
import { useQuery } from '@apollo/react-hooks';
import gql from 'graphql-tag';
import { linkify, nl2br } from 'lib/text';

const useStyles = makeStyles(theme => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '600px',
      width: '90%',
    },
  },
  dialogContent: {
    padding: '24px',
    display: 'flex',
    gap: '24px',
    minHeight: '200px',
    flexDirection: 'row',
    [theme.breakpoints.down('sm')]: {
      flexDirection: 'column',
    },
  },
  descriptionSection: {
    flex: '1 1 60%',
    textAlign: 'left',
    overflowWrap: 'anywhere',
  },
  iconSection: {
    flex: '0 0 40%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  badgeImage: {
    width: '100%',
    maxWidth: '150px',
    height: 'auto',
  },
  description: {
    fontSize: '14px',
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(2),
  },
}));

const GET_BADGE_QUERY = gql`
  query GetBadge($id: String!) {
    GetBadge(id: $id) {
      id
      name
      description
      icon
    }
  }
`;

function renderText(text) {
  return linkify(nl2br(text), { defaultProtocol: 'https' });
}

// Keep the two legacy formats (<br> and simple labelled links) without
// rendering arbitrary HTML or forwarding attributes from the description.
export function BadgeDescription({ description }) {
  if (!description) return null;

  const text = description.replace(/<br\s*\/?>/gi, '\n');
  const anchor = /<a(\s[^>]*)>([^<]*)<\/a>/gi;
  const parts = [];
  let start = 0;
  let match;
  while ((match = anchor.exec(text))) {
    const [, attributes, rawLabel] = match;
    const label = nl2br(rawLabel);
    parts.push(renderText(text.slice(start, match.index)));
    const href = attributes.match(
      /\shref\s*=\s*(["'])(https?:\/\/[^"'<>\s]+)\1/i
    );
    parts.push(
      href ? (
        <a key={match.index} href={href[2].replace(/&amp;/g, '&')}>
          {label}
        </a>
      ) : (
        label
      )
    );
    start = anchor.lastIndex;
  }
  parts.push(renderText(text.slice(start)));
  return parts;
}

function ShowAwardedBadgeDialog({ user, onClose }) {
  const classes = useStyles();
  const { loading, error, data } = useQuery(GET_BADGE_QUERY, {
    variables: { id: user.majorBadgeId },
    skip: !user.majorBadgeId,
  });

  const badge = data?.GetBadge;

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{badge?.name || t`Loading...`}</DialogTitle>
      <DialogContent className={classes.dialogContent}>
        {loading ? (
          <CircularProgress />
        ) : error ? (
          <Typography color="error">{t`Error loading badge details`}</Typography>
        ) : (
          <>
            <div className={classes.descriptionSection}>
              <Typography className={classes.description} component="div">
                <BadgeDescription description={badge?.description} />
              </Typography>
            </div>
            <div className={classes.iconSection}>
              {badge?.icon && (
                <img
                  src={badge.icon}
                  alt={badge.name}
                  className={classes.badgeImage}
                />
              )}
            </div>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="primary">
          {t`Close`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ShowAwardedBadgeDialog;
