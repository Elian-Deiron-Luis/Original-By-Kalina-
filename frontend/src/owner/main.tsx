import { render } from 'preact';
import '../shared/theme.css';
import './owner.css';
import { OwnerApp } from './owner-app';

const root = document.getElementById('app');

if (!root) {
  throw new Error('App root element not found');
}

render(<OwnerApp />, root);
