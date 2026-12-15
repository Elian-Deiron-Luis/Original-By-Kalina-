import { render } from 'preact';
import '../shared/theme.css';
import './customer.css';
import { CustomerApp } from './customer-app';

const root = document.getElementById('app');

if (!root) {
  throw new Error('App root element not found');
}

render(<CustomerApp />, root);
