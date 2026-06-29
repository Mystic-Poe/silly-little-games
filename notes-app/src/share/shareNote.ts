/**
 * Share = one note out. v1 is plain export (system share sheet) + a
 * push-to-Google-Doc path. Single note only. NO background sync — that's v2.
 */
import Share from 'react-native-share';
import type {Note} from '../db/types';

function asPlainText(note: Note): string {
  const header = note.summary ? `${note.summary}\n\n` : '';
  return `${header}${note.body}`.trim();
}

/** Plain export via the OS share sheet. Works today, no auth. */
export async function exportNote(note: Note): Promise<void> {
  await Share.open({
    title: note.summary || 'note',
    message: asPlainText(note),
    failOnCancel: false,
  });
}

/**
 * Push a single note to a new Google Doc.
 *
 * TODO(step 7): wire Google OAuth (Docs API scope) and create a doc:
 *   1. obtain an access token (e.g. @react-native-google-signin/google-signin)
 *   2. POST https://docs.googleapis.com/v1/documents { title }
 *   3. batchUpdate insertText with summary + body
 * Keep it single-note and on-demand. No tokens are stored beyond the session.
 */
export async function pushToGoogleDoc(_note: Note): Promise<string> {
  throw new Error('pushToGoogleDoc: TODO(step 7) — Google OAuth + Docs API');
}
