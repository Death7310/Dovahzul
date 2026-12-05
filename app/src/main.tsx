// SPDX-License-Identifier: GPL-3.0-or-later
// Entry point.
import { render } from 'preact';
import { App } from './App';
import './styles/app.css';

const root = document.getElementById('app');
if (root) render(<App />, root);
