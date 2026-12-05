// SPDX-License-Identifier: GPL-3.0-or-later
// A plain screen with a title and a note: used for an address with nothing at it.

export function Placeholder({ title, note }: { title: string; note?: string }) {
  return (
    <section class="placeholder">
      <h1>{title}</h1>
      <p>This part of the app is not built yet.</p>
      {note ? <p>{note}</p> : null}
    </section>
  );
}
