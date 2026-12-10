// SPDX-License-Identifier: GPL-3.0-or-later
// "Check for updates" (docs/decisions-log.md item 28): asks only when pressed, says what will happen before it happens,
// and shows the download as it arrives.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { UpdateHow, UpdateState } from '../../platform/update';
import { getUpdater, megabytes } from '../../platform/update';

const INSTALL_LABEL: Record<UpdateHow, string> = {
  installer: 'Download and install',
  replace: 'Download and install',
  android: 'Download and install',
  manual: 'Download',
  page: 'Open the release page',
  reload: 'Reload to use it',
};

/** What pressing the install button will do, said before it is pressed. */
function plan(how: UpdateHow): string {
  switch (how) {
    case 'installer':
      return "The program downloads it, checks it against GitHub's checksum, closes, installs it and opens again.";
    case 'replace':
      return "The program downloads it, checks it against GitHub's checksum, closes, puts it in place of this version and opens again.";
    case 'manual':
      return "This copy cannot replace itself where it is (it may be running from the disk image, or from a folder you cannot change). The program downloads the new version, checks it against GitHub's checksum and opens it; you then drag the app onto Applications.";
    case 'android':
      return "The app downloads it and checks it against GitHub's checksum; then Android asks you to confirm.";
    case 'page':
      return 'There is no file for this system in the release, so the release page opens in your browser.';
    case 'reload':
      return '';
  }
}

export function UpdateSection() {
  const updater = useMemo(() => getUpdater(), []);
  const [state, setState] = useState<UpdateState>({ stage: 'idle' });
  useEffect(() => (updater ? updater.subscribe(setState) : undefined), [updater]);

  if (!updater) return <p class="muted">This copy of the app cannot check for updates.</p>;
  const native = updater.kind !== 'web';
  const busy = state.stage === 'checking' || state.stage === 'downloading' || state.stage === 'installing';

  const check = async () => {
    setState({ stage: 'checking' });
    setState(await updater.check());
  };
  const install = async () => {
    if (state.stage === 'available' && state.size) setState({ stage: 'downloading', received: 0, total: state.size });
    setState(await updater.install());
  };

  let status: preact.ComponentChildren = null;
  switch (state.stage) {
    case 'idle':
      break;
    case 'checking':
      status = 'Checking…';
      break;
    case 'current':
      status = `You have the newest version (${state.version}).`;
      break;
    case 'available':
      status =
        state.how === 'reload' ? (
          'A new version has been fetched.'
        ) : (
          <>
            Version {state.version} is available{state.size ? ` (${megabytes(state.size)})` : ''}.{' '}
            <a href={state.page} target="_blank" rel="noopener noreferrer">
              What is new
            </a>
          </>
        );
      break;
    case 'downloading':
      status = `Downloading: ${megabytes(state.received)} of ${megabytes(state.total)}.`;
      break;
    case 'installing':
    case 'done':
      status = state.message;
      break;
    case 'error':
      status = (
        <>
          {state.message}
          {state.page ? (
            <>
              {' '}
              <a href={state.page} target="_blank" rel="noopener noreferrer">
                The release page
              </a>
            </>
          ) : null}
        </>
      );
      break;
  }

  return (
    <div class="updates">
      <p class="muted">
        {native
          ? 'The app checks for a new version only when you press the button. Checking asks GitHub, where the project publishes its releases: GitHub sees your internet address, and nothing else is sent. Updating keeps your settings and progress.'
          : 'The web version is updated from its own site. Pressing the button asks the site for a newer version.'}
      </p>
      <p>
        <button type="button" onClick={() => void check()} disabled={busy}>
          Check for updates
        </button>
      </p>
      {state.stage === 'downloading' ? <progress class="update-progress" value={state.received} max={state.total || 1} aria-label="Download" /> : null}
      <p class={`update-status${state.stage === 'error' ? ' note note-warn' : ''}`} role="status" aria-live="polite">
        {status}
      </p>
      {state.stage === 'available' ? (
        <>
          {plan(state.how) ? <p class="muted small">{plan(state.how)}</p> : null}
          <button type="button" class="primary" onClick={() => void install()}>
            {INSTALL_LABEL[state.how]}
          </button>
        </>
      ) : null}
    </div>
  );
}
